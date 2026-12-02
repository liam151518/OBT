import { auth, currentUser } from "@clerk/nextjs/server";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { CopyCode } from "@/components/account/copy-code";
import { StatusPill } from "@/components/desk/ui/primitives";
import { getAllProducts } from "@/data/products";
import { formatCents, formatDateTime, formatShortDate } from "@/lib/format";
import { NewMessageForm, ProfileFormClient, ReviewComposer } from "./account-forms";

export const dynamic = "force-dynamic";

const FALLBACK_THUMBS = new Map(getAllProducts().map((p) => [p.slug, p.representative.src]));

export default async function AccountHome({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  const { userId } = await auth();
  const requested = (await searchParams).section ?? "orders";
  const section =
    requested === "newsletter" || requested === "ekklesia"
      ? "ekklesia"
      : requested === "messages" || requested === "support"
        ? "support"
        : requested === "reviews" || requested === "profile"
          ? requested
          : "orders";
  const title =
    section === "ekklesia" ? "Ekklesia" : section === "support" ? "Support" : section[0].toUpperCase() + section.slice(1);

  if (!userId) {
    return (
      <main>
        <h1 className="font-serif text-4xl tracking-tight">Orders</h1>
        <a
          href="/sign-in?redirect_url=/account"
          className="mt-6 inline-flex h-11 items-center rounded-xl bg-ink px-6 text-sm font-semibold text-white"
        >
          Sign in
        </a>
      </main>
    );
  }

  const [orders, posts, tickets, profile, myReviews, user] = await Promise.all([
    fetchQuery(api.checkout.listForUser, { userId }),
    fetchQuery(api.desk.listBroadcasts, {}),
    fetchQuery(api.desk.listMyTickets, { userId }),
    fetchQuery(api.desk.profile, { userId }),
    fetchQuery(api.desk.listMyReviews, { userId }),
    currentUser(),
  ]);

  const picks = orders.flatMap((order) =>
    order.lines.map((line) => ({
      key: `${order._id}-${line._id}`,
      orderId: String(order._id),
      slug: line.productSlug,
      name: line.productName,
      color: line.colorName,
      size: line.size,
      image: line.image || FALLBACK_THUMBS.get(line.productSlug),
    })),
  );

  async function saveProfile(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session.userId) return;
    await fetchMutation(api.desk.saveProfile, {
      userId: session.userId,
      email: String(formData.get("email") ?? "").trim(),
      name: String(formData.get("name") ?? "").trim(),
      phone: String(formData.get("phone") || "").trim() || undefined,
      address: {
        line: String(formData.get("line") ?? "").trim(),
        city: String(formData.get("city") ?? "").trim(),
        province: String(formData.get("province") ?? "Gauteng"),
        postalCode: String(formData.get("postalCode") ?? "").trim(),
      },
      newsletterOptIn: formData.get("newsletter") === "on",
    });
    revalidatePath("/account");
  }

  async function sendMessage(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session.userId) return;
    const rawOrderId = String(formData.get("orderId") ?? "").trim();
    await fetchMutation(api.desk.openTicket, {
      userId: session.userId,
      email: String(formData.get("email") ?? "").trim(),
      subject: String(formData.get("subject") ?? "").trim(),
      body: String(formData.get("body") ?? "").trim(),
      orderId: rawOrderId ? (rawOrderId as Id<"orders">) : undefined,
    });
    revalidatePath("/account");
  }

  async function replyThread(ticketId: Id<"tickets">, formData: FormData) {
    "use server";
    const session = await auth();
    if (!session.userId) return;
    const body = String(formData.get("body") ?? "").trim();
    if (!body) return;
    await fetchMutation(api.desk.replyMyTicket, {
      userId: session.userId,
      ticketId,
      body,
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
      title: String(formData.get("title") ?? ""),
      body: String(formData.get("body") ?? ""),
    });
    revalidatePath("/account");
  }

  const orderOptions = [
    { value: "", label: "General inquiry (no specific order)" },
    ...orders.map((o) => ({
      value: String(o._id),
      label: `${o.reference ?? "Order"} · ${formatCents(o.totalCents)}`,
    })),
  ];

  return (
    <main className="space-y-6">
      <h1 className="font-serif text-4xl tracking-tight">{title}</h1>

      {/* ORDERS */}
      {section === "orders" ? (
        orders.length === 0 ? (
          <div className="rounded-2xl border border-black/10 bg-bone/55 p-10">
            <h2 className="font-serif text-2xl tracking-tight">No orders yet</h2>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => {
              const firstLine = order.lines[0];
              const thumb =
                firstLine?.image ||
                (firstLine ? FALLBACK_THUMBS.get(firstLine.productSlug) : undefined) ||
                "/products/solid-color-t-shirt-black-1.webp";
              const totalUnits = order.lines.reduce((s, l) => s + l.quantity, 0);

              return (
                <Link
                  key={order._id}
                  href={`/account/orders/${order._id}`}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white p-4 transition hover:border-black/25 hover:bg-bone/30"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <img
                      src={thumb}
                      alt=""
                      className="h-16 w-13 shrink-0 rounded-lg border border-black/10 bg-white object-contain p-1"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-sm font-semibold text-ink">
                          {order.reference}
                        </span>
                        <StatusPill status={order.status} />
                      </div>
                      <p className="tabular mt-1 text-xs text-ink/60">
                        {formatShortDate(order.createdAt)} · {totalUnits}{" "}
                        {totalUnits === 1 ? "piece" : "pieces"} · {order.deliveryMethod ?? "standard"}
                      </p>
                    </div>
                  </div>
                  <span className="font-serif text-xl tabular">{formatCents(order.totalCents)}</span>
                </Link>
              );
            })}
          </div>
        )
      ) : null}

      {/* NEWSLETTER (read-only broadcasts) */}
      {section === "ekklesia" ? (
        posts.length === 0 ? (
          <div className="rounded-2xl border border-black/10 bg-bone/55 p-10">
            <h2 className="font-serif text-2xl tracking-tight">Nothing gathered yet</h2>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <article key={post._id} className="rounded-2xl border border-black/10 bg-bone/65 p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-serif text-2xl tracking-tight">{post.title}</h2>
                  <span className="tabular text-xs text-ink/55">
                    Valid until {formatShortDate(post.endsAt)}
                  </span>
                </div>
                <p className="mt-3 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-ink/80">
                  {post.body}
                </p>
                {post.code ? (
                  <div className="mt-4 flex items-center gap-3">
                    <CopyCode code={post.code} />
                    {post.discountPercent ? (
                      <span className="tabular text-xs font-semibold text-ink">
                        {post.discountPercent}% off at checkout
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )
      ) : null}

      {/* MESSAGES */}
      {section === "support" ? (
        <div className="space-y-6">
          {tickets.length === 0 ? (
            <div className="rounded-2xl border border-black/10 bg-bone/55 p-8">
              <h2 className="font-serif text-2xl tracking-tight">No support yet</h2>
            </div>
          ) : (
            <div className="space-y-4">
              {tickets.map((ticket) => (
                <article
                  key={ticket._id}
                  className="space-y-3 rounded-2xl border border-black/10 bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-ink">{ticket.subject}</h3>
                      {ticket.orderReference ? (
                        <span className="rounded-lg bg-bone px-2 py-0.5 font-mono text-xs">
                          {ticket.orderReference}
                        </span>
                      ) : null}
                    </div>
                    <StatusPill status={ticket.status} />
                  </div>

                  <div className="space-y-2.5">
                    {ticket.messages.map((m) => (
                      <div
                        key={m._id}
                        className={`rounded-xl p-3.5 text-sm ${
                          m.author === "customer"
                            ? "bg-bone/65 text-ink"
                            : "border border-black/10 bg-white text-ink"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] text-ink/55">
                          <span className="font-semibold uppercase tracking-wider">
                            {m.author === "customer" ? "You" : "One Body Temple"}
                          </span>
                          <span className="tabular">{formatDateTime(m.createdAt)}</span>
                        </div>
                        <p className="mt-1.5 whitespace-pre-wrap leading-6">{m.body}</p>
                      </div>
                    ))}
                  </div>

                  <form action={replyThread.bind(null, ticket._id)} className="flex gap-2 pt-2">
                    <input
                      name="body"
                      required
                      placeholder="Write a reply…"
                      className="h-10 flex-1 rounded-xl border border-black/15 bg-white px-3.5 text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/15"
                    />
                    <button
                      type="submit"
                      className="h-10 rounded-xl bg-ink px-4 text-xs font-semibold text-white"
                    >
                      Reply
                    </button>
                  </form>
                </article>
              ))}
            </div>
          )}

          <NewMessageForm
            email={user?.primaryEmailAddress?.emailAddress ?? profile?.email ?? ""}
            orderOptions={orderOptions}
            action={sendMessage}
          />
        </div>
      ) : null}

      {/* REVIEWS */}
      {section === "reviews" ? (
        <div className="space-y-6">
          {picks.length === 0 ? (
            <div className="rounded-2xl border border-black/10 bg-bone/55 p-10">
              <h2 className="font-serif text-2xl tracking-tight">No pieces to review yet</h2>
            </div>
          ) : (
            <ReviewComposer picks={picks} action={sendReview} />
          )}

          {myReviews.length > 0 ? (
            <div className="space-y-3">
              <h2 className="font-serif text-2xl tracking-tight">Submitted reviews</h2>
              {myReviews.map((r) => (
                <article key={r._id} className="rounded-2xl border border-black/10 bg-white p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">
                      {r.title} · {r.rating}/5
                    </span>
                    <StatusPill status={r.status === "pending" ? "review_pending" : r.status} />
                  </div>
                  <p className="mt-2 text-sm leading-6 text-ink/75">{r.body}</p>
                </article>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* PROFILE */}
      {section === "profile" ? (
        <ProfileFormClient
          defaultName={profile?.name ?? user?.fullName ?? ""}
          defaultEmail={profile?.email ?? user?.primaryEmailAddress?.emailAddress ?? ""}
          allEmails={(user?.emailAddresses ?? []).map((e) => e.emailAddress)}
          imageUrl={user?.imageUrl}
          defaultPhone={profile?.phone ?? ""}
          defaultLine={profile?.address?.line ?? ""}
          defaultCity={profile?.address?.city ?? ""}
          defaultProvince={profile?.address?.province ?? "Gauteng"}
          defaultPostalCode={profile?.address?.postalCode ?? ""}
          defaultNewsletter={Boolean(profile?.newsletterOptIn)}
          action={saveProfile}
        />
      ) : null}
    </main>
  );
}
