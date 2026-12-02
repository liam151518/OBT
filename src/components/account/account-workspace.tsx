"use client";

import { CreditRoom } from "@/components/account/credit-room";
import { EkklesiaRoom } from "@/components/account/ekklesia-room";
import { ExchangeRoom } from "@/components/account/exchange-room";
import { OrdersRoom } from "@/components/account/orders-room";
import { ProfileRoom } from "@/components/account/profile-room";
import { ReviewsRoom } from "@/components/account/reviews-room";
import { SupportRoom } from "@/components/account/support-room";
import type {
  AccountBroadcast,
  AccountCommunityNote,
  AccountCreditWallet,
  AccountNavCounts,
  AccountOrder,
  AccountProfileData,
  AccountReviewPick,
  AccountSection,
  AccountTicket,
} from "@/components/account/types";
import type { Product } from "@/data/products";

export function AccountWorkspace({
  section,
  orders,
  wallet,
  posts,
  communityNotes,
  tickets,
  picks,
  catalog,
  profile,
  counts,
  orderOptions,
  initialOrderId,
  initialTopic,
  previewMode = false,
  baseHref = "/account",
  extraQuery = "",
  onSaveProfile,
  onToggleNewsletter,
  onCreateTicket,
  onReplyTicket,
  onSubmitReview,
  onJoinExchangeWaitlist,
}: {
  section: AccountSection;
  orders: AccountOrder[];
  wallet: AccountCreditWallet;
  posts: AccountBroadcast[];
  communityNotes: AccountCommunityNote[];
  tickets: AccountTicket[];
  picks: AccountReviewPick[];
  catalog: Product[];
  profile: AccountProfileData;
  counts: AccountNavCounts;
  orderOptions: { value: string; label: string }[];
  initialOrderId?: string;
  initialTopic?: string;
  previewMode?: boolean;
  baseHref?: string;
  extraQuery?: string;
  onSaveProfile?: (formData: FormData) => Promise<void>;
  onToggleNewsletter?: (next: boolean) => Promise<void>;
  onCreateTicket?: (formData: FormData) => Promise<void>;
  onReplyTicket?: (ticketId: string, formData: FormData) => Promise<void>;
  onSubmitReview?: (formData: FormData) => Promise<void>;
  onJoinExchangeWaitlist?: (formData: FormData) => Promise<void>;
}) {
  switch (section) {
    case "credit":
      return <CreditRoom wallet={wallet} />;

    case "ekklesia":
      return (
        <EkklesiaRoom
          posts={posts}
          communityNotes={communityNotes}
          newsletterOptIn={profile.newsletterOptIn}
          onToggleNewsletter={onToggleNewsletter}
          baseHref={baseHref}
          extraQuery={extraQuery}
        />
      );

    case "support":
      return (
        <SupportRoom
          tickets={tickets}
          email={profile.email}
          orderOptions={orderOptions}
          initialOrderId={initialOrderId}
          initialTopic={initialTopic}
          onCreateTicket={onCreateTicket}
          onReplyTicket={onReplyTicket}
        />
      );

    case "reviews":
      return (
        <ReviewsRoom
          picks={picks}
          catalog={catalog}
          onSubmitReview={onSubmitReview}
        />
      );

    case "exchange":
      return (
        <ExchangeRoom
          picks={picks}
          name={profile.name}
          email={profile.email}
          onJoinWaitlist={onJoinExchangeWaitlist}
          baseHref={baseHref}
          extraQuery={extraQuery}
        />
      );

    case "profile":
      return (
        <ProfileRoom
          profile={profile}
          previewMode={previewMode}
          onSaveProfile={onSaveProfile}
        />
      );

    case "orders":
    default:
      return (
        <OrdersRoom
          orders={orders}
          picks={picks}
          posts={posts}
          tickets={tickets}
          catalog={catalog}
          profile={profile}
          counts={counts}
          creditCents={wallet.availableCents}
          baseHref={baseHref}
          extraQuery={extraQuery}
        />
      );
  }
}
