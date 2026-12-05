import { auth, currentUser } from "@clerk/nextjs/server";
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
