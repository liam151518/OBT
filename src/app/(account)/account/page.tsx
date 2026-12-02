import { auth, currentUser } from "@clerk/nextjs/server";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { CopyCode } from "@/components/account/copy-code";
import { formatCents } from "@/lib/format";
import { orderStatusLabel } from "@/lib/order-status";

export const dynamic = "force-dynamic";

const PROVINCES = ["Gauteng", "Western Cape", "KwaZulu-Natal", "Eastern Cape", "Free State", "Mpumalanga", "Limpopo", "North West", "Northern Cape"];
const field = "mt-1 h-12 w-full rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink";

export default async function AccountHome({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const { userId } = await auth();
  const section = (await searchParams).section ?? "orders";
  if (!userId) {
    return (
      <main>
        <h1 className="font-serif text-4xl tracking-tight">Orders</h1>
        <a href="/sign-in?redirect_url=/account" className="mt-6 inline-flex h-12 items-center rounded-full bg-ink px-6 text-sm font-medium text-white">
          Sign in
        </a>
      </main>
    );
  }
  const [orders, posts, tickets, profile] = await Promise.all([
    fetchQuery(api.checkout.listForUser, { userId }),
    fetchQuery(api.desk.listBroadcasts, {}),
    fetchQuery(api.desk.listMyTickets, { userId }),
    fetchQuery(api.desk.profile, { userId }),
  ]);
  const user = await currentUser();
  const detailed = (
    await Promise.all(orders.map((order) => fetchQuery(api.checkout.getMine, { userId, orderId: order._id }).catch(() => null)))
  ).filter((item) => item !== null);
  const picks = detailed.flatMap((item) =>
    item.lines.map((line) => ({
      orderId: item.order._id,
      slug: line.productSlug,
      name: line.productName,
      color: line.colorName,
      size: line.size,
    })),
  );

  async function saveProfile(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session.userId) return;
    await fetchMutation(api.desk.saveProfile, {
      userId: session.userId,
      email: String(formData.get("email")),
      name: String(formData.get("name")),
      phone: String(formData.get("phone") || "") || undefined,
      address: {
        line: String(formData.get("line") ?? ""),
        city: String(formData.get("city") ?? ""),
        province: String(formData.get("province") ?? "Gauteng"),
        postalCode: String(formData.get("postalCode") ?? ""),
      },
      newsletterOptIn: formData.get("newsletter") === "on",
    });
    revalidatePath("/account");
  }

  async function sendMessage(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session.userId) return;
    await fetchMutation(api.desk.openTicket, {
      userId: session.userId,
      email: String(formData.get("email")),
      subject: String(formData.get("subject")),
      body: String(formData.get("body")),
    });
    revalidatePath("/account");
  }

  async function sendReview(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session.userId) return;
    const [orderId, productSlug] = String(formData.get("pick") ?? "").split("::");
    if (!orderId || !productSlug) return;
    await fetchMutation(api.desk.submitReview, {
      userId: session.userId,
      productSlug,
      orderId: orderId as Id<"orders">,
      rating: Number(formData.get("rating") ?? 5),
      title: String(formData.get("title")),
      body: String(formData.get("body")),
    });
    revalidatePath("/account");
  }

  return (
    <main>
      <h2 className="font-serif text-3xl tracking-tight capitalize">{section}</h2>
      {section === "orders" ? (
        <ul className="mt-6 divide-y divide-black/10 border-y border-black/10">
          {orders.length === 0 ? (
            <li className="py-8 text-ink/70">No orders yet.</li>
          ) : (
            orders.map((order) => (
              <li key={order._id}>
                <Link href={`/account/orders/${order._id}`} className="flex items-center justify-between gap-4 py-5">
                  <span>
                    <span className="block font-medium">{order.reference}</span>
                    <span className="mt-1 inline-flex rounded-full bg-bone px-3 py-1 text-xs">{orderStatusLabel(order.status)}</span>
                  </span>
                  <span className="tabular-nums">{formatCents(order.totalCents)}</span>
                </Link>
              </li>
            ))
          )}
        </ul>
      ) : null}
      {section === "newsletter" ? (
        <ul className="mt-6 space-y-4">
          {posts.length === 0 ? (
            <li className="text-ink/70">No posts right now.</li>
          ) : (
            posts.map((post) => (
              <li key={post._id} className="rounded-3xl bg-bone p-6">
                <p className="font-serif text-2xl tracking-tight">{post.title}</p>
                <p className="mt-2 max-w-xl text-sm leading-6 text-ink/70">{post.body}</p>
                {post.code ? <CopyCode code={post.code} /> : null}
              </li>
            ))
          )}
        </ul>
      ) : null}
      {section === "messages" ? (
        <div className="mt-6 space-y-4">
          {tickets.length === 0 ? <p className="text-ink/70">No messages.</p> : tickets.map((ticket) => (
            <article key={ticket._id} className="rounded-3xl bg-bone p-5">
              <p className="font-medium">{ticket.subject}</p>
              <p className="mt-1 text-sm capitalize text-ink/60">{ticket.status}</p>
            </article>
          ))}
          <form action={sendMessage} className="grid max-w-lg gap-4 pt-4">
            <input type="hidden" name="email" value={user?.primaryEmailAddress?.emailAddress ?? profile?.email ?? ""} />
            <label className="text-sm">
              Subject
              <input name="subject" required className={field} />
            </label>
            <label className="text-sm">
              Message
              <textarea name="body" required minLength={1} className="mt-1 min-h-28 w-full rounded-3xl border border-black/10 bg-white p-4 outline-none focus:ring-2 focus:ring-ink" />
            </label>
            <button className="h-12 w-fit rounded-full bg-ink px-6 text-sm font-medium text-white">Send</button>
          </form>
        </div>
      ) : null}
      {section === "reviews" ? (
        picks.length === 0 ? (
          <p className="mt-6 max-w-md text-ink/70">Buy a piece before writing a review.</p>
        ) : (
          <form action={sendReview} className="mt-6 grid max-w-lg gap-4">
            <fieldset className="grid gap-2">
              <legend className="text-sm">Piece</legend>
              {picks.map((pick) => (
                <label key={`${pick.orderId}-${pick.slug}-${pick.size}`} className="flex items-center gap-3 rounded-2xl bg-bone px-4 py-3 text-sm">
                  <input type="radio" name="pick" value={`${pick.orderId}::${pick.slug}`} required />
                  {pick.name} · {pick.color} · {pick.size}
                </label>
              ))}
            </fieldset>
            <label className="text-sm">
              Title
              <input name="title" required className={field} />
            </label>
            <label className="text-sm">
              Review
              <textarea name="body" required minLength={24} className="mt-1 min-h-28 w-full rounded-3xl border border-black/10 bg-white p-4 outline-none focus:ring-2 focus:ring-ink" />
            </label>
            <button className="h-12 w-fit rounded-full bg-ink px-6 text-sm font-medium text-white">Send</button>
          </form>
        )
      ) : null}
      {section === "profile" ? (
        <form action={saveProfile} className="mt-6 grid max-w-lg gap-4">
          <label className="text-sm">Name<input name="name" defaultValue={profile?.name ?? user?.fullName ?? ""} className={field} /></label>
          <label className="text-sm">Email<input name="email" type="email" defaultValue={profile?.email ?? user?.primaryEmailAddress?.emailAddress ?? ""} className={field} /></label>
          <label className="text-sm">Phone<input name="phone" defaultValue={profile?.phone ?? ""} className={field} /></label>
          <label className="text-sm">Street<input name="line" defaultValue={profile?.address?.line ?? ""} className={field} /></label>
          <label className="text-sm">City<input name="city" defaultValue={profile?.address?.city ?? ""} className={field} /></label>
          <label className="text-sm">
            Province
            <select name="province" defaultValue={profile?.address?.province ?? "Gauteng"} className={field}>
              {PROVINCES.map((province) => <option key={province}>{province}</option>)}
            </select>
          </label>
          <label className="text-sm">Postal code<input name="postalCode" defaultValue={profile?.address?.postalCode ?? ""} className={field} /></label>
          <label className="flex items-center justify-between text-sm">
            Newsletter
            <span className="relative inline-flex">
              <input type="checkbox" name="newsletter" defaultChecked={profile?.newsletterOptIn} className="peer sr-only" />
              <span className="block h-7 w-12 rounded-full bg-black/10 peer-checked:bg-ink" />
              <span className="pointer-events-none absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition peer-checked:translate-x-5" />
            </span>
          </label>
          <button className="h-12 w-fit rounded-full bg-ink px-6 text-sm font-medium text-white">Save</button>
        </form>
      ) : null}
    </main>
  );
}
