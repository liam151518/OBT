import { AccountNav } from "@/components/account/account-nav";
import { AccountWorkspace } from "@/components/account/account-workspace";
import {
  parseAccountSection,
  type AccountBroadcast,
  type AccountCommunityNote,
  type AccountCreditWallet,
  type AccountNavCounts,
  type AccountOrder,
  type AccountProfileData,
  type AccountReviewPick,
  type AccountTicket,
} from "@/components/account/types";
import { getAllProducts } from "@/data/products";
import { formatCents } from "@/lib/format";

const BASE_MS = Date.UTC(2026, 11, 2, 10, 0, 0);

export function AccountPreviewHarness({
  sectionRaw,
  state = "rich",
}: {
  sectionRaw?: string;
  state?: "rich" | "empty";
}) {
  const section = parseAccountSection(sectionRaw);
  const catalog = getAllProducts();
  const isEmpty = state === "empty";

  const orders: AccountOrder[] = isEmpty
    ? []
    : [
        {
          _id: "ord_preview_active",
          reference: "OBT-2409",
          status: "packing",
          totalCents: 260_000,
          goodsCents: 260_000,
          shelfGoodsCents: 325_000,
          packSavingsCents: 65_000,
          earnedCreditCents: 15_000,
          deliveryMethod: "insured",
          shippingCents: 0,
          payerName: "Liam Santos",
          email: "liam@onebodytemple.co.za",
          phone: "082 419 8820",
          address: {
            line: "14 Melrose Boulevard, Melrose Arch",
            city: "Johannesburg",
            province: "Gauteng",
            postalCode: "2196",
          },
          createdAt: BASE_MS - 2 * 86_400_000,
          paidAt: BASE_MS - 2 * 86_400_000,
          lines: [
            {
              _id: "line_1",
              productSlug: "washed-cotton",
              productName: "Washed Cotton",
              colorName: "All 5 colours",
              size: "L",
              quantity: 5,
              unitPriceCents: 52_000,
              lineTotalCents: 260_000,
              packSize: 5,
              founderPack: true,
              image: "/products/washed-cotton-black-1.webp",
            },
          ],
        },
        {
          _id: "ord_preview_past",
          reference: "OBT-2381",
          status: "delivered",
          totalCents: 185_250,
          goodsCents: 185_250,
          shelfGoodsCents: 210_000,
          packSavingsCents: 24_750,
          earnedCreditCents: 15_000,
          deliveryMethod: "standard",
          shippingCents: 0,
          payerName: "Liam Santos",
          email: "liam@onebodytemple.co.za",
          phone: "082 419 8820",
          address: {
            line: "14 Melrose Boulevard, Melrose Arch",
            city: "Johannesburg",
            province: "Gauteng",
            postalCode: "2196",
          },
          createdAt: BASE_MS - 19 * 86_400_000,
          paidAt: BASE_MS - 19 * 86_400_000,
          lines: [
            {
              _id: "line_2",
              productSlug: "solid-color-t-shirt",
              productName: "Solid Color T-Shirt",
              colorName: "Black",
              size: "L",
              quantity: 3,
              unitPriceCents: 46_750,
              lineTotalCents: 140_250,
              packSize: 3,
              image: "/products/solid-color-t-shirt-black-1.webp",
            },
            {
              _id: "line_3",
              productSlug: "runner-cap",
              productName: "Runner Cap",
              colorName: "Black",
              size: "One Size",
              quantity: 1,
              unitPriceCents: 45_000,
              lineTotalCents: 45_000,
              packSize: 1,
              image: "/products/runner-cap-black-1.webp",
            },
          ],
        },
      ];

  const wallet: AccountCreditWallet = isEmpty
    ? {
        availableCents: 0,
        lifetimeEarnedCents: 0,
        expiringSoonAt: null,
        entries: [],
      }
    : {
        availableCents: 15_000,
        lifetimeEarnedCents: 30_000,
        expiringSoonAt: BASE_MS + 71 * 86_400_000,
        entries: [
          {
            _id: "cr_1",
            amountCents: 15_000,
            remainingCents: 15_000,
            expiresAt: BASE_MS + 71 * 86_400_000,
            createdAt: BASE_MS - 2 * 86_400_000,
            status: "active",
            earnedFromReference: "OBT-2409",
            spentOnReference: null,
          },
          {
            _id: "cr_2",
            amountCents: 15_000,
            remainingCents: 0,
            expiresAt: BASE_MS + 54 * 86_400_000,
            createdAt: BASE_MS - 19 * 86_400_000,
            status: "used",
            earnedFromReference: "OBT-2381",
            spentOnReference: "OBT-2409",
          },
        ],
      };

  const posts: AccountBroadcast[] = isEmpty
    ? []
    : [
        {
          _id: "bc_1",
          title: "1 Corinthians 6:19 to 20 · Stewarding the Daily Discipline",
          body: "Training when nobody is watching is the quiet proof of what you believe you were entrusted with. Use STEWARD10 on any single piece or pack before Sunday evening.",
          code: "STEWARD10",
          discountPercent: 10,
          startsAt: BASE_MS - 3 * 86_400_000,
          endsAt: BASE_MS + 6 * 86_400_000,
        },
      ];

  const communityNotes: AccountCommunityNote[] = isEmpty
    ? []
    : [
        {
          _id: "cn_1",
          productSlug: "washed-cotton",
          productName: "Washed Cotton",
          rating: 5,
          title: "Heavyweight drape holds through training",
          body: "Heavyweight drape holds its collar shape after three weeks of morning sessions. Went true to size in L.",
          authorName: "Daniel M.",
          createdAt: BASE_MS - 8 * 86_400_000,
        },
        {
          _id: "cn_2",
          productSlug: "runner-cap",
          productName: "Runner Cap",
          rating: 5,
          title: "Breathes cleanly on 10km road runs",
          body: "Light crown, zero sweat-stain ring after rinsing in cold water.",
          authorName: "Caleb V.",
          createdAt: BASE_MS - 14 * 86_400_000,
        },
      ];

  const tickets: AccountTicket[] = isEmpty
    ? []
    : [
        {
          _id: "tk_1",
          subject: "Insured courier tracking on OBT-2409",
          status: "waiting",
          orderId: "ord_preview_active",
          orderReference: "OBT-2409",
          createdAt: BASE_MS - 86_400_000,
          updatedAt: BASE_MS - 18_000_000,
          messages: [
            {
              _id: "m_1",
              author: "customer",
              body: "Morning team, checking if my Founder's Pack dispatches before Friday?",
              createdAt: BASE_MS - 86_400_000,
            },
            {
              _id: "m_2",
              author: "staff",
              body: "Morning Liam. All five colourways in size L passed inspection today and hand over to Insured Courier tomorrow morning with live pin delivery.",
              createdAt: BASE_MS - 18_000_000,
            },
          ],
        },
      ];

  const picks: AccountReviewPick[] = isEmpty
    ? []
    : [
        {
          key: "pick_1",
          orderId: "ord_preview_active",
          slug: "washed-cotton",
          name: "Washed Cotton",
          color: "All 5 colours",
          size: "L",
          quantity: 5,
          image: "/products/washed-cotton-black-1.webp",
          reference: "OBT-2409",
          orderedAt: BASE_MS - 2 * 86_400_000,
          existing: null,
        },
        {
          key: "pick_2",
          orderId: "ord_preview_past",
          slug: "solid-color-t-shirt",
          name: "Solid Color T-Shirt",
          color: "Black",
          size: "L",
          quantity: 3,
          image: "/products/solid-color-t-shirt-black-1.webp",
          reference: "OBT-2381",
          orderedAt: BASE_MS - 19 * 86_400_000,
          existing: {
            rating: 5,
            title: "Solid Color T-Shirt",
            body: "Clean shoulder seam and zero shrinkage in cold wash.",
            status: "published",
          },
        },
        {
          key: "pick_3",
          orderId: "ord_preview_past",
          slug: "runner-cap",
          name: "Runner Cap",
          color: "Black",
          size: "One Size",
          quantity: 1,
          image: "/products/runner-cap-black-1.webp",
          reference: "OBT-2381",
          orderedAt: BASE_MS - 19 * 86_400_000,
          existing: null,
        },
      ];

  const profile: AccountProfileData = {
    name: "Liam Santos",
    email: "liam@onebodytemple.co.za",
    allEmails: ["liam@onebodytemple.co.za"],
    phone: isEmpty ? "" : "082 419 8820",
    line: isEmpty ? "" : "14 Melrose Boulevard, Melrose Arch",
    city: isEmpty ? "" : "Johannesburg",
    province: "Gauteng",
    postalCode: isEmpty ? "" : "2196",
    newsletterOptIn: !isEmpty,
    memberSince: BASE_MS - 60 * 86_400_000,
  };

  const counts: AccountNavCounts = {
    totalOrders: orders.length,
    activeOrders: isEmpty ? 0 : 1,
    piecesOwned: isEmpty ? 0 : 9,
    openTickets: isEmpty ? 0 : 1,
    unreviewedCount: picks.filter((p) => !p.existing).length,
    broadcastCount: posts.length,
    standingWord: isEmpty ? "Member" : "Founder",
  };

  const extraQuery = `room=account&state=${state}`;

  return (
    <AccountNav
      name={profile.name}
      email={profile.email}
      creditCents={wallet.availableCents}
      isStaff
      counts={counts}
      baseHref="/design-preview"
      extraQuery={extraQuery}
      previewMode
      forcedSection={section}
    >
      <AccountWorkspace
        section={section}
        orders={orders}
        wallet={wallet}
        posts={posts}
        communityNotes={communityNotes}
        tickets={tickets}
        picks={picks}
        catalog={catalog}
        profile={profile}
        counts={counts}
        orderOptions={[
          { value: "", label: "General inquiry (no specific order)" },
          ...orders.map((o) => ({
            value: o._id,
            label: `${o.reference ?? "Order"} · ${formatCents(o.totalCents)}`,
          })),
        ]}
        previewMode
        baseHref="/design-preview"
        extraQuery={extraQuery}
      />
    </AccountNav>
  );
}
