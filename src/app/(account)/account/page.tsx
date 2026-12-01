import { auth, currentUser } from "@clerk/nextjs/server";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { formatCents } from "@/lib/format";
import { isAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

const PROVINCES = ["Gauteng", "Western Cape", "KwaZulu-Natal", "Eastern Cape", "Free State", "Mpumalanga", "Limpopo", "North West", "Northern Cape"];

export default async function AccountHome({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const { userId } = await auth();
  const section = (await searchParams).section ?? "orders";
  if (!userId) {
    return (
      <main className="p-8">
        <h1 className="font-serif text-4xl">Orders</h1>
        <a href="/sign-in?redirect_url=/account" className="mt-6 inline-block rounded-full bg-ink px-6 py-3 text-sm font-medium text-white">Sign in</a>
      </main>
    );
  }
  const [orders, posts, tickets, profile, staff] = await Promise.all([
    fetchQuery(api.checkout.listForUser, { userId }),
    fetchQuery(api.desk.listBroadcasts, {}),
    fetchQuery(api.desk.listMyTickets, { userId }),
    fetchQuery(api.desk.profile, { userId }),
    isAdmin(),
  ]);
  const user = await currentUser();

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
    await fetchMutation(api.desk.submitReview, {
      userId: session.userId,
      productSlug: String(formData.get("slug")),
      orderId: String(formData.get("orderId")) as Id<"orders">,
      rating: Number(formData.get("rating") ?? 5),
      title: String(formData.get("title")),
      body: String(formData.get("body")),
    });
    revalidatePath("/account");
  }

  return (
    <main>
      <h1 className="font-serif text-5xl tracking-tight capitalize">{section}</h1>
      {section === "orders" ? (
        <ul className="mt-6 space-y-3">
          {orders.length === 0 ? <li>No orders</li> : orders.map((order) => (
            <li key={order._id}>
              <Link href={`/account/orders/${order._id}`} className="block rounded-2xl bg-studio p-4">
                <p>{order.reference} · {order.status}</p>
                <p className="tabular-nums">{formatCents(order.totalCents)}</p>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {section === "newsletter" ? (
        <ul className="mt-6 space-y-3">
          {posts.length === 0 ? <li>No posts</li> : posts.map((post) => (
            <li key={post._id} className="rounded-2xl bg-studio p-4">
              <p>{post.title}</p>
              <p className="mt-2 text-sm text-ink/70">{post.body}</p>
              {post.code ? <p className="mt-3 tabular-nums">{post.code}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {section === "messages" ? (
        <div className="mt-6 space-y-4">
          {tickets.length === 0 ? <p>No messages</p> : tickets.map((ticket) => (
            <article key={ticket._id} className="rounded-2xl bg-studio p-4">
              <p>{ticket.subject}</p>
              <p className="text-sm text-ink/60">{ticket.status}</p>
            </article>
          ))}
          <form action={sendMessage} className="grid max-w-md gap-3">
            <input type="hidden" name="email" value={user?.primaryEmailAddress?.emailAddress ?? profile?.email ?? ""} />
            <input name="subject" required placeholder="Subject" className="h-12 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
            <textarea name="body" required minLength={1} className="min-h-28 rounded-2xl border border-black/10 bg-white p-4 outline-none focus:ring-2 focus:ring-ink" />
            <button className="h-12 rounded-full bg-ink text-sm font-medium text-white">Send</button>
          </form>
        </div>
      ) : null}
      {section === "reviews" ? (
        <form action={sendReview} className="mt-6 grid max-w-md gap-3">
          <input name="title" required placeholder="Title" className="h-12 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
          <input name="slug" required placeholder="Product" className="h-12 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
          <input name="orderId" required placeholder="Order" className="h-12 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
          <textarea name="body" required minLength={24} placeholder="Review" className="min-h-28 rounded-2xl border border-black/10 bg-white p-4 outline-none focus:ring-2 focus:ring-ink" />
          <button className="h-12 rounded-full bg-ink text-sm font-medium text-white">Send</button>
        </form>
      ) : null}
      {section === "profile" ? (
        <form action={saveProfile} className="mt-6 grid max-w-md gap-3">
          <input name="name" defaultValue={profile?.name ?? user?.fullName ?? ""} className="h-12 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
          <input name="email" type="email" defaultValue={profile?.email ?? user?.primaryEmailAddress?.emailAddress ?? ""} className="h-12 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
          <input name="phone" defaultValue={profile?.phone ?? ""} className="h-12 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
          <input name="line" defaultValue={profile?.address?.line ?? ""} placeholder="Street" className="h-12 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
          <input name="city" defaultValue={profile?.address?.city ?? ""} placeholder="City" className="h-12 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
          <select name="province" defaultValue={profile?.address?.province ?? "Gauteng"} className="h-12 rounded-full border border-black/10 bg-white px-4">
            {PROVINCES.map((province) => <option key={province}>{province}</option>)}
          </select>
          <input name="postalCode" defaultValue={profile?.address?.postalCode ?? ""} placeholder="Postal code" className="h-12 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="newsletter" defaultChecked={profile?.newsletterOptIn} />
            Newsletter
          </label>
          <button className="h-12 rounded-full bg-ink text-sm font-medium text-white">Save</button>
          {staff ? <Link href="/admin" className="text-sm">The Desk</Link> : null}
        </form>
      ) : null}
    </main>
  );
}
