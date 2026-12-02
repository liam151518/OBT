import { currentUser } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import { DeskChromeClient, type RailGroup } from "./desk-rail";

const GROUPS: RailGroup[] = [
  {
    label: "Sell",
    items: [
      { href: "/admin", label: "Overview", icon: "overview" },
      { href: "/admin/orders", label: "Orders", icon: "orders", badgeKey: "pack" },
      { href: "/admin/customers", label: "Customers", icon: "customers" },
    ],
  },
  {
    label: "Serve",
    items: [
      { href: "/admin/support", label: "Support", icon: "support", badgeKey: "tickets" },
      { href: "/admin/reviews", label: "Reviews", icon: "reviews", badgeKey: "reviews" },
    ],
  },
  {
    label: "Grow",
    items: [
      { href: "/admin/products", label: "Pricing", icon: "pricing" },
      { href: "/admin/affiliates", label: "Affiliates", icon: "affiliates" },
      { href: "/admin/payouts", label: "Payouts", icon: "payouts", badgeKey: "payouts" },
      { href: "/admin/banners", label: "Banners", icon: "banners" },
    ],
  },
];

export async function DeskShell({
  children,
  preview,
  previewBadges,
}: {
  children: React.ReactNode;
  preview?: boolean;
  previewBadges?: Record<string, number>;
}) {
  if (preview) {
    return (
      <DeskChromeClient
        groups={GROUPS}
        badges={previewBadges ?? { pack: 4, tickets: 2, reviews: 1, payouts: 0 }}
        email="qa@onebodytemple.co.za"
      >
        {children}
      </DeskChromeClient>
    );
  }

  const user = await currentUser();
  let counts = { toPack: 0, toShip: 0, openTickets: 0, pendingReviews: 0, requestedPayouts: 0 };
  try {
    counts = await fetchQuery(api.desk.counts, { secret: process.env.CONVEX_SERVER_SECRET ?? "" });
  } catch {
    // Keep zero fallbacks if Convex is momentarily unreachable
  }

  return (
    <DeskChromeClient
      groups={GROUPS}
      badges={{
        pack: counts.toPack + counts.toShip,
        tickets: counts.openTickets,
        reviews: counts.pendingReviews,
        payouts: counts.requestedPayouts,
      }}
      email={user?.primaryEmailAddress?.emailAddress ?? ""}
    >
      {children}
    </DeskChromeClient>
  );
}
