import { auth, currentUser } from "@clerk/nextjs/server";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { AccountWorkspace } from "@/components/account/account-workspace";
import {
  parseAccountSection,
  type AccountBroadcast,
  type AccountCommunityNote,
  type AccountCreditWallet,
  type AccountNavCounts,
  type AccountOrder,
  type AccountPartnerMetrics,
  type AccountProfileData,
  type AccountReviewPick,
  type AccountTicket,
} from "@/components/account/types";
import { getAllProducts } from "@/data/products";
import { formatCents } from "@/lib/format";
import { AGREEMENT_HASH, AGREEMENT_TEXT, AGREEMENT_VERSION } from "@/lib/partner-agreement";
import { withLivePrices } from "@/lib/live-catalog";
import { loyaltyWord } from "@/lib/loyalty";

export const dynamic = "force-dynamic";

const PAID_STATUS = new Set(["paid", "packing", "shipped", "delivered"]);
const ACTIVE_STATUS = new Set(["pending", "pending_payment", "paid", "packing", "shipped"]);

export default async function AccountHome({
  searchParams,
}: {
  searchParams: Promise<{ section?: string; orderId?: string; topic?: string }>;
}) {
  const { userId } = await auth();
  const query = await searchParams;
  const requested = parseAccountSection(query.section);
  // Resolved after the data load below: a customer who is not linked to an
  // affiliate has no Partner room, so the URL falls back to Orders.
  let section = requested;

  if (!userId) {
    return (
      <main className="rounded-2xl border border-black/10 bg-white p-8">
        <h1 className="font-serif text-3xl tracking-tight text-ink">Sign in to your account</h1>
        <p className="mt-1.5 text-sm text-ink/65">
          View your orders, store credit, Ekklesia dispatches, and direct support threads.
        </p>
        <a
          href="/sign-in?redirect_url=/account"
          className="mt-5 inline-flex h-11 items-center rounded-xl bg-ink px-6 text-xs font-semibold text-white"
        >
          Sign in
        </a>
      </main>
    );
  }

  const baseCatalog = getAllProducts();
  const [
    rawOrders,
    rawPosts,
    rawTickets,
    profileDoc,
    myReviews,
    user,
    catalog,
    walletData,
    partnerMetrics,
  ] = await Promise.all([
    fetchQuery(api.checkout.listForUser, { userId }).catch(() => []),
    fetchQuery(api.desk.listBroadcasts, {}).catch(() => []),
    fetchQuery(api.desk.listMyTickets, { userId }).catch(() => []),
    fetchQuery(api.desk.profile, { userId }).catch(() => null),
    fetchQuery(api.desk.listMyReviews, { userId }).catch(() => []),
    currentUser(),
    withLivePrices(baseCatalog),
    fetchQuery(api.checkout.creditLedgerForUser, { userId }).catch(async () => {
      const fallback = await fetchQuery(api.checkout.creditForUser, { userId }).catch(() => 0);
      return {
        availableCents: fallback,
        lifetimeEarnedCents: fallback,
        expiringSoonAt: null,
        entries: [],
      } satisfies AccountCreditWallet;
    }),
    fetchQuery(api.desk.partnerPortalForUser, { userId }).catch(() => null),
  ]);

  if (requested === "partner" && !partnerMetrics) section = "orders";

  const publishedPerSlug = await Promise.all(
    catalog.map(async (prod) => {
      const rows = await fetchQuery(api.desk.publishedReviews, { slug: prod.slug }).catch(
        () => [],
      );
      return rows.map(
        (r): AccountCommunityNote => ({
          _id: String(r._id),
          productSlug: prod.slug,
          productName: prod.name,
          rating: r.rating,
          title: r.title,
          body: r.body,
          authorName: r.authorName,
          createdAt: r.createdAt,
        }),
      );
    }),
  );
  const communityNotes = publishedPerSlug.flat().sort((a, b) => b.createdAt - a.createdAt);

  const fallbackThumbs = new Map(catalog.map((p) => [p.slug, p.representative.src]));

  const orders: AccountOrder[] = rawOrders.map((o) => ({
    _id: String(o._id),
    reference: o.reference,
    status: o.status,
    totalCents: o.totalCents,
    goodsCents: o.goodsCents,
    shelfGoodsCents: o.shelfGoodsCents,
    packSavingsCents: o.packSavingsCents,
    discountCents: o.discountCents,
    discountKind: o.discountKind,
    affiliateCode: o.affiliateCode,
    creditSpentCents: o.creditSpentCents,
    earnedCreditCents: o.earnedCreditCents,
    deliveryMethod: o.deliveryMethod,
    shippingCents: o.shippingCents,
    payerName: o.payerName,
    email: o.email,
    phone: o.phone,
    address: o.address,
    createdAt: o.createdAt,
    paidAt: o.paidAt,
    lines: o.lines.map((l) => ({
      _id: String(l._id),
      productSlug: l.productSlug,
      productName: l.productName,
      colorName: l.colorName,
      size: l.size,
      quantity: l.quantity,
      unitPriceCents: l.unitPriceCents,
      lineTotalCents: l.lineTotalCents,
      packSize: l.packSize,
      founderPack: l.founderPack,
      image: l.image || fallbackThumbs.get(l.productSlug),
    })),
  }));

  const paidOrders = orders.filter((o) => PAID_STATUS.has(o.status));
  const reviewFor = (orderId: string, slug: string) =>
    myReviews.find((r) => String(r.orderId) === orderId && r.productSlug === slug);

  // Deduplicate per (orderId, slug) so multi-line packs on one order show one clean rating card per piece
  const picks: AccountReviewPick[] = [];
  for (const order of paidOrders) {
    const seenSlugs = new Set<string>();
    for (const line of order.lines) {
      if (seenSlugs.has(line.productSlug)) continue;
      seenSlugs.add(line.productSlug);
      const existing = reviewFor(order._id, line.productSlug);
      picks.push({
        key: `${order._id}-${line._id}`,
        orderId: order._id,
        slug: line.productSlug,
        name: line.productName,
        color: line.colorName,
        size: line.size,
        quantity: line.quantity,
        image: line.image,
        reference: order.reference,
        orderedAt: order.createdAt,
        existing: existing
          ? {
              rating: existing.rating,
              title: existing.title,
              body: existing.body,
              status: existing.status,
            }
          : null,
      });
    }
  }

  const piecesOwned = paidOrders.reduce(
    (sum, o) => sum + o.lines.reduce((s, l) => s + l.quantity, 0),
    0,
  );
  const hasFounder = paidOrders.some((o) => o.lines.some((l) => l.founderPack));
  const lastPaidAt =
    paidOrders.map((o) => o.paidAt ?? o.createdAt).sort((a, b) => b - a)[0] ?? null;
  const rawLoyalty = loyaltyWord(paidOrders.length, lastPaidAt);
  const standingWord: AccountNavCounts["standingWord"] = hasFounder
    ? "Founder"
    : rawLoyalty === "Loyal"
      ? "Loyal"
      : rawLoyalty === "Returning"
        ? "Returning"
        : "Member";

  const counts: AccountNavCounts = {
    totalOrders: orders.length,
    activeOrders: orders.filter((o) => ACTIVE_STATUS.has(o.status)).length,
    piecesOwned,
    openTickets: rawTickets.filter((t) => t.status !== "closed").length,
    unreviewedCount: picks.filter((p) => !p.existing).length,
    broadcastCount: rawPosts.length,
    standingWord,
  };

  const posts: AccountBroadcast[] = rawPosts.map((p) => ({
    _id: String(p._id),
    title: p.title,
    body: p.body,
    code: p.code,
    discountPercent: p.discountPercent,
    startsAt: p.startsAt,
    endsAt: p.endsAt,
  }));

  const tickets: AccountTicket[] = rawTickets.map((t) => ({
    _id: String(t._id),
    subject: t.subject,
    status: t.status,
    orderId: t.orderId ? String(t.orderId) : undefined,
    orderReference: t.orderReference,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
    messages: t.messages.map((m) => ({
      _id: String(m._id),
      author: m.author,
      body: m.body,
      createdAt: m.createdAt,
    })),
  }));

  const primaryEmail =
    profileDoc?.email ?? user?.primaryEmailAddress?.emailAddress ?? "";
  const displayName = profileDoc?.name ?? user?.fullName ?? user?.firstName ?? "";

  const profile: AccountProfileData = {
    name: displayName,
    email: primaryEmail,
    allEmails: (user?.emailAddresses ?? []).map((e) => e.emailAddress),
    imageUrl: user?.imageUrl,
    phone: profileDoc?.phone ?? "",
    line: profileDoc?.address?.line ?? "",
    city: profileDoc?.address?.city ?? "",
    province: profileDoc?.address?.province ?? "Gauteng",
    postalCode: profileDoc?.address?.postalCode ?? "",
    newsletterOptIn: Boolean(profileDoc?.newsletterOptIn),
    memberSince: profileDoc?.createdAt ?? user?.createdAt ?? null,
  };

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

  async function toggleNewsletter(optIn: boolean) {
    "use server";
    const session = await auth();
    if (!session.userId) return;
    const clerkUser = await currentUser();
    const fallbackEmail = clerkUser?.primaryEmailAddress?.emailAddress ?? "";
    if (!fallbackEmail) return;
    await fetchMutation(api.desk.setNewsletterOptIn, {
      userId: session.userId,
      email: fallbackEmail,
      name: clerkUser?.fullName ?? clerkUser?.firstName ?? undefined,
      optIn,
    });
    revalidatePath("/account");
  }

  async function sendMessage(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session.userId) return;
    const rawOrderId = String(formData.get("orderId") ?? "").trim();
    // A partner opening a thread from the Partner room carries their code, so
    // the desk can route it to the partner queue. The code is resolved
    // server-side from their own profile, never trusted from the form.
    const partnerCode = partnerMetrics?.affiliate.code;
    const subject = String(formData.get("subject") ?? "").trim();
    await fetchMutation(api.desk.openTicket, {
      userId: session.userId,
      email: String(formData.get("email") ?? "").trim(),
      subject,
      body: String(formData.get("body") ?? "").trim(),
      orderId: rawOrderId ? (rawOrderId as Id<"orders">) : undefined,
      affiliateCode: subject.toLowerCase().startsWith("partner") ? partnerCode : undefined,
    });
    revalidatePath("/account");
  }

  async function replyThread(ticketId: string, formData: FormData) {
    "use server";
    const session = await auth();
    if (!session.userId) return;
    const body = String(formData.get("body") ?? "").trim();
    if (!body) return;
    await fetchMutation(api.desk.replyMyTicket, {
      userId: session.userId,
      ticketId: ticketId as Id<"tickets">,
      body,
    });
    revalidatePath("/account");
  }

  async function sendReview(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session.userId) return;
    const orderId = String(formData.get("orderId") ?? "");
    const productSlug = String(formData.get("slug") ?? "");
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

  async function joinExchangeWaitlist(formData: FormData) {
    "use server";
    const memberName = String(formData.get("name") ?? "OBT Member").trim();
    const memberEmail = String(formData.get("email") ?? "").trim();
    const intent = String(formData.get("intent") ?? "swap").trim();
    const note = String(formData.get("note") ?? "").trim();
    if (!memberEmail) return;
    await fetchMutation(api.contact.submit, {
      name: `${memberName} (OBT Exchange)`,
      email: memberEmail,
      message: `OBT Exchange early access (${intent})${note ? `: ${note}` : "."}`,
    });
  }

  // Partner actions. The mutations resolve the affiliate from the signed-in
  // userId, so nothing here can act on another partner's profile.
  async function savePartnerOnboarding(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session.userId) return;
    const step = String(formData.get("step") ?? "");
    if (step !== "how_it_works" && step !== "preferences") return;
    await fetchMutation(api.desk.savePartnerOnboarding, {
      userId: session.userId,
      step,
      ...(step === "preferences"
        ? {
            preferredPayout:
              formData.get("preferredPayout") === "bank" ? "bank" : "store_credit",
            marketingContact: formData.get("marketingContact") === "on",
            publicNameAllowed: formData.get("publicNameAllowed") === "on",
          }
        : {}),
    });
    revalidatePath("/account");
  }

  async function signPartnerAgreement(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session.userId) return;
    const hdrs = await headers();
    const ip =
      hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      hdrs.get("x-real-ip") ||
      "0.0.0.0";
    await fetchMutation(api.desk.signAffiliateAgreement, {
      userId: session.userId,
      signedName: String(formData.get("signedName") ?? ""),
      confirmedEmail: String(formData.get("confirmedEmail") ?? ""),
      consentAccepted: formData.getAll("consent").map(String),
      documentHash: AGREEMENT_HASH,
      documentText: AGREEMENT_TEXT,
      version: AGREEMENT_VERSION,
      ip,
      userAgent: hdrs.get("user-agent") ?? undefined,
    });
    revalidatePath("/account");
  }

  async function savePartnerBank(formData: FormData) {
    "use server";
    const session = await auth();
    if (!session.userId) return;
    await fetchMutation(api.desk.saveAffiliateBankDetails, {
      userId: session.userId,
      accountName: String(formData.get("accountName") ?? ""),
      bankName: String(formData.get("bankName") ?? ""),
      accountNumber: String(formData.get("accountNumber") ?? ""),
      branchCode: String(formData.get("branchCode") ?? ""),
      ownAccount: formData.get("ownAccount") === "on",
      differentHolderConfirmed: formData.get("differentHolderConfirmed") === "on",
    });
    revalidatePath("/account");
  }

  async function requestPartnerPayout(amountRands: number, method: "store_credit" | "bank") {
    "use server";
    const session = await auth();
    if (!session.userId) throw new Error("Not signed in");
    await fetchMutation(api.desk.requestAffiliatePayout, {
      userId: session.userId,
      amountCents: Math.round(amountRands * 100),
      method,
    });
    revalidatePath("/account");
  }

  const orderOptions = [
    { value: "", label: "General inquiry (no specific order)" },
    ...orders.map((o) => ({
      value: o._id,
      label: `${o.reference ?? "Order"} · ${formatCents(o.totalCents)}`,
    })),
  ];

  return (
    <main>
      <AccountWorkspace
        section={section}
        orders={orders}
        wallet={walletData}
        posts={posts}
        communityNotes={communityNotes}
        tickets={tickets}
        picks={picks}
        catalog={catalog}
        profile={profile}
        counts={counts}
        orderOptions={orderOptions}
        initialOrderId={query.orderId ?? ""}
        initialTopic={query.topic ?? ""}
        partner={partnerMetrics as AccountPartnerMetrics | null}
        onSignPartnerAgreement={signPartnerAgreement}
        onSavePartnerBank={savePartnerBank}
        onRequestPartnerPayout={requestPartnerPayout}
        onSavePartnerOnboarding={savePartnerOnboarding}
        onSaveProfile={saveProfile}        onToggleNewsletter={toggleNewsletter}
        onCreateTicket={sendMessage}
        onReplyTicket={replyThread}
        onSubmitReview={sendReview}
        onJoinExchangeWaitlist={joinExchangeWaitlist}
      />
    </main>
  );
}
