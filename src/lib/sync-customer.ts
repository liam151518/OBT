import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { fetchMutation } from "convex/nextjs";
import { api } from "../../convex/_generated/api";

/**
 * A Clerk webhook only fires for sign-ups that happen after the endpoint
 * exists. This records whoever is signed in on this request, so people who
 * joined before the webhook still show up the next time they open the site.
 */
export async function syncSignedInCustomer() {
  const secret = process.env.CONVEX_SERVER_SECRET;
  if (!secret) return;
  const { userId } = await auth();
  if (!userId) return;
  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress?.trim().toLowerCase();
  if (!user || !email) return;
  const createdAt = user.createdAt && user.createdAt > 1e12 ? user.createdAt : undefined;
  await fetchMutation(api.desk.upsertFromClerk, {
    secret,
    userId,
    email,
    name: [user.firstName, user.lastName].filter(Boolean).join(" ").trim(),
    createdAt,
  }).catch(() => null);
}

/**
 * Copies every Clerk account into customers. The webhook does not replay
 * people who signed up before it existed, and a visit only records the
 * person who is signed in. The desk Customers page calls this.
 */
export async function syncAllClerkCustomers(secret: string) {
  if (!secret) return;
  const client = await clerkClient();
  const limit = 100;
  let offset = 0;
  for (;;) {
    const page = await client.users.getUserList({ limit, offset });
    await Promise.all(
      page.data.map(async (user) => {
        const email = (
          user.emailAddresses.find((item) => item.id === user.primaryEmailAddressId)?.emailAddress ??
          user.emailAddresses[0]?.emailAddress
        )
          ?.trim()
          .toLowerCase();
        if (!email) return;
        const createdAt = user.createdAt > 1e12 ? user.createdAt : undefined;
        await fetchMutation(api.desk.upsertFromClerk, {
          secret,
          userId: user.id,
          email,
          name: [user.firstName, user.lastName].filter(Boolean).join(" ").trim(),
          createdAt,
        });
      }),
    );
    if (page.data.length < limit) break;
    offset += limit;
  }
}
