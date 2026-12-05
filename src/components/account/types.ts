export type AccountSection =
  | "orders"
  | "credit"
  | "ekklesia"
  | "support"
  | "reviews"
  | "exchange"
  | "profile"
  | "partner";

export function parseAccountSection(raw?: string | null): AccountSection {
  if (!raw) return "orders";
  if (raw === "newsletter" || raw === "ekklesia") return "ekklesia";
  if (raw === "messages" || raw === "support") return "support";
  if (raw === "wallet" || raw === "credit") return "credit";
  if (raw === "resell" || raw === "resale" || raw === "exchange") return "exchange";
  if (raw === "affiliate" || raw === "partner") return "partner";
  if (raw === "reviews" || raw === "profile" || raw === "orders") return raw;
  return "orders";
}

export const SECTION_META: Record<
  AccountSection,
  { label: string; headline: string; subtitle: string }
> = {
  orders: {
    label: "Orders",
    headline: "Orders & Rotation",
    subtitle: "Active deliveries, past receipts, and every piece in your locker.",
  },
  credit: {
    label: "Credit",
    headline: "Store Credit",
    subtitle: "Available balance, 90-day grant windows, and order milestones.",
  },
  ekklesia: {
    label: "Ekklesia",
    headline: "Ekklesia",
    subtitle: "The gathered daily word, studio dispatches, and member reflections.",
  },
  support: {
    label: "Support",
    headline: "Direct Support",
    subtitle: "Speak directly with the One Body Temple desk on sizing, orders, or care.",
  },
  reviews: {
    label: "Reviews",
    headline: "Verified Reviews",
    subtitle: "Rate the pieces you own. Stars alone are enough, notes are welcome.",
  },
  exchange: {
    label: "Exchange",
    headline: "OBT Exchange",
    subtitle: "Verified member-to-member resale and size swaps, built on order lineage.",
  },
  profile: {
    label: "Profile",
    headline: "Profile & Delivery",
    subtitle: "Personal details, saved South African courier address, and preferences.",
  },
  partner: {
    label: "Partner",
    headline: "Partner Dashboard",
    subtitle: "Your code, referred visits, attributed orders, and commission earned.",
  },
};

export type AccountPartnerMetrics = {
  affiliate: {
    _id: string;
    name: string;
    code: string;
    status: string;
    discountPercent: number;
    commissionPercent: number;
    createdAt: number;
  };
  agreementSigned: boolean;
  agreement: {
    version: string;
    signedName: string;
    signedAt: number;
    documentHash: string;
    documentText: string | null;
    signatureText: string;
    email: string | null;
    ip: string;
    userAgent: string | null;
    identityMethod: string | null;
    consentAccepted: string[];
  } | null;
  onboarding: {
    steps: string[];
    acknowledgedAt: number | null;
    preferredPayout: "store_credit" | "bank" | null;
    marketingContact: boolean | null;
    publicNameAllowed: boolean | null;
    completedAt: number | null;
  };
  bankSummary: {
    accountName: string;
    bankName: string;
    maskedAccount: string;
    branchCode: string;
    updatedAt: number;
  } | null;
  payouts: {
    _id: string;
    amountCents: number;
    bonusCents: number | null;
    method: "store_credit" | "bank";
    status: "requested" | "paid" | "rejected";
    reason: string | null;
    createdAt: number;
    updatedAt: number;
    proofUrl: string | null;
  }[];
  ledger: {
    _id: string;
    type: "earned" | "granted" | "spent" | "adjusted";
    amountCents: number;
    balanceCents: number;
    note: string | null;
    createdAt: number;
  }[];
  balanceCents: number;
  availableToRequestCents: number;
  pendingPayoutCents: number;
  lifetimeEarnedCents: number;
  paidOrders: number;
  waitingOrders: number;
  attributedRevenueCents: number;
  commissionCents: number;
  referredVisits: number;
  byDay: { day: string; cents: number; previousCents: number; orders: number }[];
  topProducts: { slug: string; name: string; units: number; cents: number }[];
  funnel: { key: string; label: string; raw: number; ordered: number }[];
  recentOrders: {
    _id: string;
    reference: string | null;
    cents: number;
    commissionCents: number;
    createdAt: number;
    units: number;
  }[];
};

export type AccountNavCounts = {
  totalOrders: number;
  activeOrders: number;
  piecesOwned: number;
  openTickets: number;
  unreviewedCount: number;
  broadcastCount: number;
  standingWord: "Member" | "Returning" | "Loyal" | "Founder";
};

export type AccountOrderLine = {
  _id: string;
  productSlug: string;
  productName: string;
  colorName: string;
  size: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  packSize?: number;
  founderPack?: boolean;
  image?: string;
};

export type AccountOrder = {
  _id: string;
  reference?: string;
  status: string;
  totalCents: number;
  goodsCents?: number;
  shelfGoodsCents?: number;
  packSavingsCents?: number;
  discountCents?: number;
  discountKind?: "affiliate" | "broadcast" | "keep_offer";
  affiliateCode?: string;
  creditSpentCents?: number;
  earnedCreditCents?: number;
  deliveryMethod?: "standard" | "insured" | "founder";
  shippingCents?: number;
  payerName?: string;
  email?: string;
  phone?: string;
  address?: {
    line: string;
    city: string;
    province: string;
    postalCode: string;
  };
  createdAt: number;
  paidAt?: number;
  lines: AccountOrderLine[];
};

export type AccountCreditEntry = {
  _id: string;
  amountCents: number;
  remainingCents: number;
  expiresAt: number;
  createdAt: number;
  status: "active" | "used" | "expired";
  earnedFromReference: string | null;
  spentOnReference: string | null;
};

export type AccountCreditWallet = {
  availableCents: number;
  lifetimeEarnedCents: number;
  expiringSoonAt: number | null;
  entries: AccountCreditEntry[];
};

export type AccountBroadcast = {
  _id: string;
  title: string;
  body: string;
  code?: string;
  discountPercent?: number;
  startsAt: number;
  endsAt: number;
};

export type AccountTicketMessage = {
  _id: string;
  author: "customer" | "staff" | "ai";
  body: string;
  createdAt: number;
};

export type AccountTicket = {
  _id: string;
  subject: string;
  status: "open" | "waiting" | "closed";
  orderId?: string;
  orderReference: string | null;
  createdAt: number;
  updatedAt: number;
  messages: AccountTicketMessage[];
};

export type AccountReviewPick = {
  key: string;
  orderId: string;
  slug: string;
  name: string;
  color: string;
  size: string;
  quantity: number;
  image?: string;
  reference?: string;
  orderedAt: number;
  existing: {
    rating: number;
    title: string;
    body: string;
    status: string;
  } | null;
};

export type AccountCommunityNote = {
  _id: string;
  productSlug: string;
  productName: string;
  rating: number;
  title: string;
  body: string;
  authorName: string;
  createdAt: number;
};

export type AccountProfileData = {
  name: string;
  email: string;
  allEmails: string[];
  imageUrl?: string;
  phone: string;
  line: string;
  city: string;
  province: string;
  postalCode: string;
  newsletterOptIn: boolean;
  memberSince: number | null;
};
