import { auth, currentUser } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import { AccountNav } from "@/components/account/account-nav";
import type { AccountNavCounts } from "@/components/account/types";
import { loyaltyWord } from "@/lib/loyalty";
import { isAdmin } from "@/lib/session";
import { syncSignedInCustomer } from "@/lib/sync-customer";

const RECOGNISED = new Set(["paid", "packing", "shipped", "delivered"]);
const ACTIVE_STATUS = new Set(["pending", "pending_payment", "paid", "packing", "shipped"]);

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await syncSignedInCustomer();
  const { userId } = await auth();
  let credit = 0;
  let staff = false;
  let name = "";
  let email = "";
  let imageUrl: string | undefined;
  let partner = false;
  let counts: AccountNavCounts = {
    totalOrders: 0,
    activeOrders: 0,
    piecesOwned: 0,
    openTickets: 0,
    unreviewedCount: 0,
    broadcastCount: 0,
    standingWord: "Member",
  };

  if (userId) {
    const [user, amount, admin, orders, tickets, myReviews, broadcasts, partnerRow] =
      await Promise.all([
        currentUser(),
        fetchQuery(api.checkout.creditForUser, { userId }).catch(() => 0),
        isAdmin(),
        fetchQuery(api.checkout.listForUser, { userId }).catch(() => []),
        fetchQuery(api.desk.listMyTickets, { userId }).catch(() => []),
        fetchQuery(api.desk.listMyReviews, { userId }).catch(() => []),
        fetchQuery(api.desk.listBroadcasts, {}).catch(() => []),
        fetchQuery(api.desk.partnerMetricsForUser, { userId }).catch(() => null),
      ]);
    credit = amount;
    staff = admin;
    partner = Boolean(partnerRow);
    name = user?.fullName || user?.firstName || "";
    email = user?.primaryEmailAddress?.emailAddress ?? "";
    imageUrl = user?.imageUrl;

    const paidOrders = orders.filter((o) => RECOGNISED.has(o.status));
    const piecesOwned = paidOrders.reduce(
      (sum, o) => sum + o.lines.reduce((s, l) => s + l.quantity, 0),
      0,
    );
    const hasFounder = paidOrders.some((o) => o.lines.some((l) => l.founderPack));
    const lastPaidAt =
      paidOrders
        .map((o) => o.paidAt ?? o.createdAt)
        .sort((a, b) => b - a)[0] ?? null;
    const rawLoyalty = loyaltyWord(paidOrders.length, lastPaidAt);
    const standingWord: AccountNavCounts["standingWord"] = hasFounder
      ? "Founder"
      : rawLoyalty === "Loyal"
        ? "Loyal"
        : rawLoyalty === "Returning"
          ? "Returning"
          : "Member";

    const reviewedKeys = new Set(
      myReviews.map((r) => `${String(r.orderId)}:${r.productSlug}`),
    );
    let unreviewedCount = 0;
    for (const order of paidOrders) {
      const seenSlugs = new Set<string>();
      for (const line of order.lines) {
        if (seenSlugs.has(line.productSlug)) continue;
        seenSlugs.add(line.productSlug);
        if (!reviewedKeys.has(`${String(order._id)}:${line.productSlug}`)) {
          unreviewedCount += 1;
        }
      }
    }

    counts = {
      totalOrders: orders.length,
      activeOrders: orders.filter((o) => ACTIVE_STATUS.has(o.status)).length,
      piecesOwned,
      openTickets: tickets.filter((t) => t.status !== "closed").length,
      unreviewedCount,
      broadcastCount: broadcasts.length,
      standingWord,
    };
  }

  return (
    <AccountNav
      name={name}
      email={email}
      imageUrl={imageUrl}
      creditCents={credit}
      isStaff={staff}
      isPartner={partner}
      counts={counts}
    >
      {children}
    </AccountNav>
  );
}
