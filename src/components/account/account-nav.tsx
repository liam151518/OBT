"use client";

import { useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BagDrawer } from "@/components/buying/bag-drawer";
import {
  parseAccountSection,
  SECTION_META,
  type AccountNavCounts,
  type AccountSection,
} from "@/components/account/types";
import { openBagDrawer, useBagDrawer, useCartLines } from "@/lib/cart-store";
import { formatCents } from "@/lib/format";
import { pieceCount } from "@/lib/order-summary";

const LOCKER_SECTIONS: {
  id: AccountSection;
  label: string;
  icon: "box" | "wallet" | "note" | "chat" | "star" | "swap" | "user";
  soon?: boolean;
}[] = [
  { id: "orders", label: "Orders", icon: "box" },
  { id: "credit", label: "Credit", icon: "wallet" },
  { id: "reviews", label: "Reviews", icon: "star" },
  { id: "exchange", label: "Exchange", icon: "swap", soon: true },
];

const COMMUNITY_SECTIONS: {
  id: AccountSection;
  label: string;
  icon: "box" | "wallet" | "note" | "chat" | "star" | "swap" | "user" | "handshake";
}[] = [
  { id: "ekklesia", label: "Ekklesia", icon: "note" },
  { id: "support", label: "Support", icon: "chat" },
  { id: "profile", label: "Profile", icon: "user" },
];

const PARTNER_SECTIONS: {
  id: AccountSection;
  label: string;
  icon: "box" | "wallet" | "note" | "chat" | "star" | "swap" | "user" | "handshake";
}[] = [{ id: "partner", label: "Partner", icon: "handshake" }];

const RAIL_SECTIONS = [...LOCKER_SECTIONS, ...COMMUNITY_SECTIONS];

const MOBILE_PRIMARY: AccountSection[] = ["orders", "credit", "ekklesia", "support"];

function resolveCurrent(pathname: string, raw: string | null): AccountSection {
  if (pathname.startsWith("/account/orders/")) return "orders";
  return parseAccountSection(raw);
}

export function SectionIcon({
  kind,
  className = "h-[17px] w-[17px] shrink-0",
}: {
  kind: (typeof RAIL_SECTIONS)[number]["icon"];
  className?: string;
}) {
  switch (kind) {
    case "box":
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.55">
          <path d="M2.5 5.4 8 2.4l5.5 3v5.2L8 13.6l-5.5-3V5.4Z" strokeLinejoin="round" />
          <path d="M2.5 5.4 8 8.3l5.5-2.9M8 8.3v5.3" strokeLinejoin="round" />
        </svg>
      );
    case "wallet":
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.55">
          <rect x="2" y="3.5" width="12" height="9" rx="2" />
          <path d="M2 6.5h12M10.5 9.5h1.5" strokeLinecap="round" />
        </svg>
      );
    case "note":
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.55">
          <path d="M3 3h10v10H3V3Z" rx="1.5" strokeLinejoin="round" />
          <path d="M5.5 6h5M5.5 8.5h5M5.5 11h3" strokeLinecap="round" />
        </svg>
      );
    case "chat":
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.55">
          <path d="M2.5 3.3h11v7.4H6.2l-3.7 2.5V3.3Z" strokeLinejoin="round" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.55">
          <path
            d="m8 2.2 1.7 3.5 3.9.6-2.8 2.7.7 3.9L8 11.1l-3.5 1.8.7-3.9L2.4 6.3l3.9-.6L8 2.2Z"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "swap":
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.55">
          <path d="M3 5.5h9.5m0 0L10 3m2.5 2.5L10 8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13 10.5H3.5m0 0L6 8m-2.5 2.5L6 13" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "user":
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.55">
          <circle cx="8" cy="5.2" r="2.5" />
          <path d="M3 13.4c0-2.4 2.2-4.1 5-4.1s5 1.7 5 4.1" strokeLinecap="round" />
        </svg>
      );
    case "handshake":
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.55">
          <path d="M2 6.2 5 4l3 2.4L11 4l3 2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5 8.6 7.4 11a1 1 0 0 0 1.4 0L11 8.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M2 6.2v3.2L4.4 12M14 6.2v3.2L11.6 12" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

function railItemStyle(active: boolean) {
  return active
    ? "bg-ink text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_14px_rgba(14,14,14,0.16)]"
    : "text-ink/80 hover:bg-white hover:text-ink hover:shadow-[0_1px_2px_rgba(14,14,14,0.06)] hover:ring-1 hover:ring-black/[0.08] active:translate-y-px";
}

function utilityBtnStyle() {
  return "bg-white text-ink ring-1 ring-black/[0.1] shadow-[0_1px_0_#fff,0_1px_2px_rgba(14,14,14,0.05)] transition hover:bg-bone/60 hover:ring-black/20 active:translate-y-px active:shadow-[inset_0_1px_2px_rgba(14,14,14,0.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
}

function buildSectionHref(baseHref: string, sec: AccountSection, extraQuery?: string) {
  const params = new URLSearchParams(extraQuery || "");
  if (sec === "orders" && baseHref === "/account") {
    const rest = params.toString();
    return rest ? `/account?${rest}` : "/account";
  }
  params.set("section", sec);
  const qs = params.toString();
  return qs ? `${baseHref}?${qs}` : baseHref;
}

function badgeForSection(
  sec: AccountSection,
  counts: AccountNavCounts,
  creditCents: number,
  active: boolean,
) {
  const pillCls = active
    ? "bg-white/18 text-white"
    : "bg-black/[0.06] text-ink/75";

  if (sec === "orders" && counts.totalOrders > 0) {
    return (
      <span className={`tabular rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${pillCls}`}>
        {counts.totalOrders}
      </span>
    );
  }
  if (sec === "credit" && creditCents > 0) {
    return (
      <span className={`tabular rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${pillCls}`}>
        {formatCents(creditCents)}
      </span>
    );
  }
  if (sec === "ekklesia" && counts.broadcastCount > 0) {
    return (
      <span className={`tabular rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${pillCls}`}>
        {counts.broadcastCount}
      </span>
    );
  }
  if (sec === "support" && counts.openTickets > 0) {
    return (
      <span
        className={`tabular rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
          active ? "bg-white text-ink" : "bg-ink text-white"
        }`}
      >
        {counts.openTickets}
      </span>
    );
  }
  if (sec === "reviews" && counts.unreviewedCount > 0) {
    return (
      <span
        className={`tabular rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
          active ? "bg-white text-ink" : "bg-ink text-white"
        }`}
      >
        {counts.unreviewedCount}
      </span>
    );
  }
  if (sec === "exchange") {
    return (
      <span
        className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
          active ? "bg-white/18 text-white" : "bg-white text-ink/60 ring-1 ring-black/10"
        }`}
      >
        Soon
      </span>
    );
  }
  return null;
}

function MemberPassCard({
  name,
  email,
  imageUrl,
  creditCents,
  counts,
  creditHref,
}: {
  name: string;
  email: string;
  imageUrl?: string;
  creditCents: number;
  counts: AccountNavCounts;
  creditHref: string;
}) {
  const initials = (name || email || "OB")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className="relative overflow-hidden rounded-2xl p-4 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_16px_30px_-14px_rgba(14,14,14,0.45)] ring-1 ring-black/25"
      style={{
        background:
          "linear-gradient(148deg, #090909 0%, #1C1917 48%, #3B352F 84%, #756D62 136%)",
      }}
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-white/12 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-8 h-24 w-24 rounded-full bg-bone/20 blur-2xl" />

      <div className="relative flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
        <span>Member Pass</span>
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold tracking-normal text-white ring-1 ring-white/20">
          {counts.standingWord}
        </span>
      </div>

      <div className="relative mt-2.5 flex items-center gap-3">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white/75"
          />
        ) : (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-xs font-bold tracking-tight text-ink ring-2 ring-white/70">
            {initials}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-[18px] leading-snug tracking-tight text-white">
            {name || "OBT Member"}
          </p>
          <p className="truncate text-[11px] text-white/65">{email || "Signed in"}</p>
        </div>
      </div>

      <div className="relative mt-3.5 grid grid-cols-2 gap-2 border-t border-white/14 pt-3">
        <Link
          href={creditHref}
          className="group rounded-xl bg-white/[0.07] px-2.5 py-1.5 transition hover:bg-white/[0.14]"
        >
          <span className="block text-[10px] font-medium text-white/65">Store credit</span>
          <span className="tabular mt-0.5 block text-xs font-semibold text-white">
            {formatCents(creditCents)}
          </span>
        </Link>
        <div className="rounded-xl bg-white/[0.07] px-2.5 py-1.5">
          <span className="block text-[10px] font-medium text-white/65">In rotation</span>
          <span className="tabular mt-0.5 block text-xs font-semibold text-white">
            {counts.piecesOwned} {counts.piecesOwned === 1 ? "piece" : "pieces"}
          </span>
        </div>
      </div>
    </div>
  );
}

function ShellInner({
  name,
  email,
  imageUrl,
  creditCents,
  isStaff,
  counts: rawCounts,
  baseHref = "/account",
  extraQuery = "",
  previewMode = false,
  forcedSection,
  isPartner = false,
  children,
}: {
  name: string;
  email: string;
  imageUrl?: string;
  creditCents: number;
  isStaff: boolean;
  counts?: Partial<AccountNavCounts>;
  baseHref?: string;
  extraQuery?: string;
  previewMode?: boolean;
  forcedSection?: AccountSection;
  isPartner?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lines = useCartLines();
  const bagCount = pieceCount(lines);
  const bagOpen = useBagDrawer();
  const { signOut } = useClerk();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const current =
    forcedSection ?? resolveCurrent(pathname, searchParams.get("section"));
  const meta = SECTION_META[current];

  const counts: AccountNavCounts = {
    totalOrders: rawCounts?.totalOrders ?? 0,
    activeOrders: rawCounts?.activeOrders ?? 0,
    piecesOwned: rawCounts?.piecesOwned ?? 0,
    openTickets: rawCounts?.openTickets ?? 0,
    unreviewedCount: rawCounts?.unreviewedCount ?? 0,
    broadcastCount: rawCounts?.broadcastCount ?? 0,
    standingWord: rawCounts?.standingWord ?? "Member",
  };

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname, searchParams]);

  const handleSignOut = () => {
    if (previewMode) return;
    void signOut({ redirectUrl: "/" });
  };

  const secondaryActive = !MOBILE_PRIMARY.includes(current);

  return (
    <div className="flex h-dvh overflow-hidden bg-[#F8F7F4] text-ink">
      {/* DESKTOP FIXED FULL-HEIGHT LEFT RAIL (NON-SCROLLING, NON-COLLAPSIBLE) */}
      <aside className="hidden h-dvh w-[284px] shrink-0 flex-col overflow-hidden border-r border-black/[0.09] bg-[#F3EFE7] lg:w-[296px] md:flex">
        <div className="px-4 pt-4">
          <div className="flex items-center justify-between pb-3.5">
            <Link
              href="/"
              aria-label="One Body Temple home"
              className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <img
                src="/obt-wordmark-black.svg"
                alt=""
                className="h-6 w-auto object-contain object-left"
              />
            </Link>
            <Link
              href="/shop"
              className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold ${utilityBtnStyle()}`}
            >
              <span>Shop</span>
              <span aria-hidden className="text-ink/50">
                ↗
              </span>
            </Link>
          </div>

          <MemberPassCard
            name={name}
            email={email}
            imageUrl={imageUrl}
            creditCents={creditCents}
            counts={counts}
            creditHref={buildSectionHref(baseHref, "credit", extraQuery)}
          />
        </div>

        <nav
          className="mt-4 flex flex-col gap-3 px-4"
          aria-label="Member account navigation"
        >
          <div className="space-y-1">
            <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/45">
              Locker
            </p>
            {LOCKER_SECTIONS.map((sec) => {
              const active = current === sec.id;
              const href = buildSectionHref(baseHref, sec.id, extraQuery);
              return (
                <Link
                  key={sec.id}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-[38px] items-center justify-between rounded-xl px-3 text-[13px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${railItemStyle(
                    active,
                  )}`}
                >
                  <span className="flex items-center gap-2.5">
                    <SectionIcon kind={sec.icon} />
                    <span>{sec.label}</span>
                  </span>
                  {badgeForSection(sec.id, counts, creditCents, active)}
                </Link>
              );
            })}
          </div>

          <div className="space-y-1">
            <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/45">
              Ekklesia &amp; Care
            </p>
            {COMMUNITY_SECTIONS.map((sec) => {
              const active = current === sec.id;
              const href = buildSectionHref(baseHref, sec.id, extraQuery);
              return (
                <Link
                  key={sec.id}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-[38px] items-center justify-between rounded-xl px-3 text-[13px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${railItemStyle(
                    active,
                  )}`}
                >
                  <span className="flex items-center gap-2.5">
                    <SectionIcon kind={sec.icon} />
                    <span>{sec.label}</span>
                  </span>
                  {badgeForSection(sec.id, counts, creditCents, active)}
                </Link>
              );
            })}
          </div>

          {isPartner ? (
            <div className="space-y-1">
              <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/45">
                Partner
              </p>
              {PARTNER_SECTIONS.map((sec) => {
                const active = current === sec.id;
                return (
                  <Link
                    key={sec.id}
                    href={buildSectionHref(baseHref, sec.id, extraQuery)}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-[38px] items-center justify-between rounded-xl px-3 text-[13px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${railItemStyle(
                      active,
                    )}`}
                  >
                    <span className="flex items-center gap-2.5">
                      <SectionIcon kind={sec.icon} />
                      <span>{sec.label}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : null}
        </nav>

        <div className="mt-auto space-y-2.5 px-4 pb-4 pt-3">
          <div className="hidden rounded-2xl border border-black/[0.08] bg-white/85 p-3 shadow-2xs [@media(min-height:820px)]:block">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-ink">Member Perks</span>
              <span className="tabular text-ink/55">SA Courier</span>
            </div>
            <p className="mt-1 text-[11px] leading-4 text-ink/65">
              Free standard courier over R 1,000 · R 150 next-order credit over R 1,800.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 border-t border-black/[0.08] pt-3">
            <button
              type="button"
              onClick={openBagDrawer}
              className={`flex h-9 items-center justify-between rounded-xl px-3 text-xs font-semibold ${utilityBtnStyle()}`}
            >
              <span>Bag</span>
              <span className="tabular rounded-md bg-bone px-1.5 py-0.5 text-[11px] font-semibold text-ink">
                {bagCount}
              </span>
            </button>

            {isStaff ? (
              <Link
                href="/admin"
                className={`flex h-9 items-center justify-between rounded-xl px-3 text-xs font-semibold ${utilityBtnStyle()}`}
              >
                <span>The Desk</span>
                <span aria-hidden className="text-ink/55">
                  ↗
                </span>
              </Link>
            ) : (
              <Link
                href="/cart"
                className={`flex h-9 items-center justify-between rounded-xl px-3 text-xs font-semibold ${utilityBtnStyle()}`}
              >
                <span>Checkout</span>
                <span aria-hidden className="text-ink/55">
                  →
                </span>
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex h-9 w-full items-center justify-center rounded-xl text-xs font-medium text-ink/65 transition hover:bg-black/[0.05] hover:text-ink active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* RIGHT PANE — ONLY SCROLLING CONTAINER */}
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        {/* MOBILE STICKY HEADER */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-black/[0.09] bg-[#F3EFE7]/95 px-4 backdrop-blur-md md:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open member menu"
              className={`grid h-9 w-9 place-items-center rounded-xl ${utilityBtnStyle()}`}
            >
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h7" strokeLinecap="round" />
              </svg>
            </button>
            <Link href="/" aria-label="One Body Temple">
              <img src="/obt-wordmark-black.svg" alt="" className="h-5 w-auto" />
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={buildSectionHref(baseHref, "credit", extraQuery)}
              className="tabular inline-flex h-8 items-center gap-1.5 rounded-full bg-ink px-3 text-[11px] font-semibold text-white shadow-xs"
            >
              <span className="text-white/70">Credit</span>
              <span>{formatCents(creditCents)}</span>
            </Link>
            <button
              type="button"
              onClick={openBagDrawer}
              aria-label={`Open bag (${bagCount} items)`}
              className={`tabular inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${utilityBtnStyle()}`}
            >
              <span>Bag</span>
              <span className="rounded-full bg-bone px-1.5 text-[11px]">{bagCount}</span>
            </button>
          </div>
        </header>

        {/* DESKTOP STICKY WORKSPACE TOP BAR */}
        <header className="hidden h-14 shrink-0 items-center justify-between border-b border-black/[0.08] bg-[#F8F7F4]/90 px-8 backdrop-blur-md md:flex lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <span className="text-xs font-medium text-ink/50">Member Sanctuary</span>
            <span className="text-ink/25" aria-hidden>
              /
            </span>
            <span className="truncate text-xs font-semibold text-ink">{meta.headline}</span>
          </div>

          <div className="flex items-center gap-2">
            {counts.activeOrders > 0 ? (
              <Link
                href={buildSectionHref(baseHref, "orders", extraQuery)}
                className="tabular inline-flex h-8 items-center gap-1.5 rounded-full bg-bone px-3 text-xs font-medium text-ink ring-1 ring-black/[0.08] transition hover:bg-bone/80"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-ink" />
                <span>
                  {counts.activeOrders} active {counts.activeOrders === 1 ? "order" : "orders"}
                </span>
              </Link>
            ) : null}

            <Link
              href={buildSectionHref(baseHref, "support", extraQuery)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium ${utilityBtnStyle()}`}
            >
              <SectionIcon kind="chat" className="h-3.5 w-3.5" />
              <span>Need help?</span>
            </Link>

            <button
              type="button"
              onClick={openBagDrawer}
              className="tabular inline-flex h-8 items-center gap-2 rounded-full bg-ink px-3.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-black active:translate-y-px"
            >
              <span>Bag</span>
              <span className="rounded-full bg-white/18 px-1.5 py-0.2 text-[11px]">{bagCount}</span>
            </button>
          </div>
        </header>

        {/* SCROLLABLE PAGE BODY */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-[1320px] px-4 pb-24 pt-5 sm:px-6 md:px-8 md:pb-12 md:pt-7 lg:px-10">
            {children}
          </div>
        </div>

        {/* MOBILE BOTTOM NAVIGATION DOCK */}
        <nav
          aria-label="Mobile member navigation"
          className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t border-black/[0.09] bg-white/95 px-1.5 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
        >
          {MOBILE_PRIMARY.map((secId) => {
            const item = RAIL_SECTIONS.find((s) => s.id === secId)!;
            const active = current === secId;
            return (
              <Link
                key={secId}
                href={buildSectionHref(baseHref, secId, extraQuery)}
                aria-current={active ? "page" : undefined}
                className={`my-1.5 flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition ${
                  active ? "bg-ink text-white shadow-xs" : "text-ink/65 hover:text-ink"
                }`}
              >
                <SectionIcon kind={item.icon} className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`my-1.5 flex flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold transition ${
              secondaryActive ? "bg-ink text-white shadow-xs" : "text-ink/65 hover:text-ink"
            }`}
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="3.5" cy="8" r="1.1" fill="currentColor" />
              <circle cx="8" cy="8" r="1.1" fill="currentColor" />
              <circle cx="12.5" cy="8" r="1.1" fill="currentColor" />
            </svg>
            <span>More</span>
          </button>
        </nav>
      </div>

      {/* MOBILE SLIDE-OVER MEMBER RAIL */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex bg-ink/45 backdrop-blur-[2px] md:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="flex h-dvh w-[84vw] max-w-[310px] flex-col overflow-y-auto border-r border-black/15 bg-[#F3EFE7] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5">
              <Link href="/" onClick={() => setDrawerOpen(false)}>
                <img src="/obt-wordmark-black.svg" alt="One Body Temple" className="h-6 w-auto" />
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className={`grid h-8 w-8 place-items-center rounded-lg text-xs font-semibold ${utilityBtnStyle()}`}
              >
                ✕
              </button>
            </div>

            <MemberPassCard
              name={name}
              email={email}
              imageUrl={imageUrl}
              creditCents={creditCents}
              counts={counts}
              creditHref={buildSectionHref(baseHref, "credit", extraQuery)}
            />

            <div className="mt-4 flex flex-col gap-1">
              {[...RAIL_SECTIONS, ...(isPartner ? PARTNER_SECTIONS : [])].map((sec) => {
                const active = current === sec.id;
                return (
                  <Link
                    key={sec.id}
                    href={buildSectionHref(baseHref, sec.id, extraQuery)}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex h-10 items-center justify-between rounded-xl px-3 text-sm font-medium transition ${railItemStyle(
                      active,
                    )}`}
                  >
                    <span className="flex items-center gap-2.5">
                      <SectionIcon kind={sec.icon} />
                      <span>{sec.label}</span>
                    </span>
                    {badgeForSection(sec.id, counts, creditCents, active)}
                  </Link>
                );
              })}
            </div>

            <div className="mt-auto space-y-2 border-t border-black/10 pt-4">
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/shop"
                  onClick={() => setDrawerOpen(false)}
                  className={`flex h-10 items-center justify-center rounded-xl text-xs font-semibold ${utilityBtnStyle()}`}
                >
                  Shop catalog
                </Link>
                {isStaff ? (
                  <Link
                    href="/admin"
                    onClick={() => setDrawerOpen(false)}
                    className={`flex h-10 items-center justify-center rounded-xl text-xs font-semibold ${utilityBtnStyle()}`}
                  >
                    The Desk ↗
                  </Link>
                ) : (
                  <Link
                    href="/cart"
                    onClick={() => setDrawerOpen(false)}
                    className={`flex h-10 items-center justify-center rounded-xl text-xs font-semibold ${utilityBtnStyle()}`}
                  >
                    View bag ({bagCount})
                  </Link>
                )}
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="h-10 w-full rounded-xl border border-black/10 bg-white text-xs font-semibold text-ink"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {bagOpen ? <BagDrawer /> : null}
    </div>
  );
}

export function AccountNav(props: {
  name: string;
  email: string;
  imageUrl?: string;
  creditCents: number;
  isStaff: boolean;
  counts?: Partial<AccountNavCounts>;
  baseHref?: string;
  extraQuery?: string;
  previewMode?: boolean;
  forcedSection?: AccountSection;
  isPartner?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Suspense>
      <ShellInner {...props} />
    </Suspense>
  );
}
