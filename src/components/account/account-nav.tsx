"use client";

import { useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useCartLines } from "@/lib/cart-store";
import { formatCents } from "@/lib/format";
import { pieceCount } from "@/lib/order-summary";

const SECTIONS = [
  { id: "orders", label: "Orders", icon: "box" },
  { id: "ekklesia", label: "Ekklesia", icon: "note" },
  { id: "support", label: "Support", icon: "chat" },
  { id: "reviews", label: "Reviews", icon: "star" },
  { id: "profile", label: "Profile", icon: "user" },
] as const;

function sectionFromPath(pathname: string, raw: string | null) {
  if (pathname.startsWith("/account/orders/")) return "orders";
  if (raw === "newsletter" || raw === "ekklesia") return "ekklesia";
  if (raw === "messages" || raw === "support") return "support";
  if (raw === "reviews" || raw === "profile") return raw;
  return "orders";
}

function SectionIcon({ kind }: { kind: (typeof SECTIONS)[number]["icon"] }) {
  const cls = "h-[18px] w-[18px] shrink-0";
  switch (kind) {
    case "box":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M2.5 5.5 8 2.5l5.5 3v5L8 13.5l-5.5-3v-5Z" />
          <path d="M2.5 5.5 8 8.5l5.5-3M8 8.5v5" />
        </svg>
      );
    case "note":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M8 2.2 9.1 5.4h3.4L10 7.4l.8 3.2L8 8.8 5.2 10.6 6 7.4 3.5 5.4h3.4L8 2.2Z" strokeLinejoin="round" />
        </svg>
      );
    case "chat":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M2.5 3.5h11v7.5H6l-3.5 2.5v-10Z" strokeLinejoin="round" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="m8 2.2 1.7 3.6 4 .5-2.9 2.8.7 4-3.5-1.9-3.5 1.9.7-4-2.9-2.8 4-.5L8 2.2Z" strokeLinejoin="round" />
        </svg>
      );
    case "user":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="8" cy="5.2" r="2.6" />
          <path d="M3 13.5c0-2.5 2.2-4.2 5-4.2s5 1.7 5 4.2" strokeLinecap="round" />
        </svg>
      );
  }
}

function tactile(active: boolean) {
  return active
    ? "bg-ink text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_18px_rgba(14,14,14,0.16)]"
    : "bg-white text-ink shadow-[0_1px_0_#fff,0_1px_2px_rgba(14,14,14,0.06)] ring-1 ring-black/10 hover:-translate-y-px hover:bg-bone active:translate-y-px active:shadow-[inset_0_1px_2px_rgba(14,14,14,0.16)]";
}

function ShellInner({
  name,
  email,
  imageUrl,
  creditCents,
  isStaff,
  children,
}: {
  name: string;
  email: string;
  imageUrl?: string;
  creditCents: number;
  isStaff: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lines = useCartLines();
  const bagCount = pieceCount(lines);
  const { signOut } = useClerk();
  const current = sectionFromPath(pathname, searchParams.get("section"));
  const initials = (name || email || "OB").slice(0, 2).toUpperCase();

  return (
    <div className="flex h-dvh overflow-hidden bg-white text-ink">
      <aside className="flex h-dvh w-[92px] shrink-0 flex-col overflow-hidden border-r border-black/10 bg-[#f7f4ee] sm:w-[280px]">
        <div className="px-3 pt-5 sm:px-5">
          <div className="flex items-center justify-between">
            <Link href="/" aria-label="One Body Temple">
              <img src="/obt-wordmark-black.svg" alt="" className="h-5 w-auto max-w-[68px] object-contain object-left sm:h-7 sm:max-w-none" />
            </Link>
            <Link href="/shop" className="hidden text-xs font-medium text-ink/60 hover:text-ink sm:inline">
              Shop
            </Link>
          </div>

          <div
            className="relative mt-4 overflow-hidden rounded-3xl px-3 py-4 text-white sm:px-4 sm:py-5"
            style={{
              background:
                "linear-gradient(155deg, #0E0E0E 0%, #24211e 46%, #5c564e 78%, #d9d2c6 140%)",
            }}
          >
            <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/15 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-10 -left-8 h-24 w-24 rounded-full bg-bone/30 blur-2xl" />
            <div className="relative flex items-center gap-3">
              {imageUrl ? (
                <img src={imageUrl} alt="" className="h-11 w-11 rounded-full object-cover ring-2 ring-white/80" />
              ) : (
                <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-xs font-semibold text-ink ring-2 ring-white/70">
                  {initials}
                </span>
              )}
              <div className="hidden min-w-0 sm:block">
                <p className="truncate font-serif text-xl leading-tight tracking-tight">{name || "Account"}</p>
                <p className="truncate text-xs text-white/70">{email}</p>
              </div>
            </div>
            <div className="relative mt-4 hidden items-center justify-between border-t border-white/15 pt-3 text-xs sm:flex">
              <span className="text-white/70">Store credit</span>
              <span className="tabular font-semibold text-white">{formatCents(creditCents)}</span>
            </div>
          </div>
        </div>

        <nav className="mt-4 flex flex-col gap-2 overflow-hidden px-3 sm:px-5" aria-label="Account">
          {SECTIONS.map((sec) => {
            const active = current === sec.id;
            const href = sec.id === "orders" ? "/account" : `/account?section=${sec.id}`;
            return (
              <Link
                key={sec.id}
                href={href}
                title={sec.label}
                className={`flex h-11 items-center justify-center gap-3 rounded-2xl px-3 text-sm font-medium transition sm:justify-start ${tactile(active)}`}
              >
                <SectionIcon kind={sec.icon} />
                <span className="hidden sm:inline">{sec.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-2 px-3 pb-5 pt-4 sm:px-5">
          {isStaff ? (
            <Link
              href="/admin"
              className={`flex h-11 items-center justify-center rounded-2xl px-3 text-xs font-semibold sm:justify-between ${tactile(false)}`}
            >
              <span className="hidden sm:inline">The Desk</span>
              <span className="sm:hidden">Desk</span>
              <span className="hidden sm:inline" aria-hidden>
                ↗
              </span>
            </Link>
          ) : null}
          <Link
            href="/cart"
            className={`flex h-11 items-center justify-center rounded-2xl px-3 text-xs font-semibold sm:justify-between ${tactile(false)}`}
          >
            <span>Bag</span>
            <span className="tabular hidden sm:inline">{bagCount}</span>
          </Link>
          <button
            type="button"
            onClick={() => void signOut({ redirectUrl: "/" })}
            className={`h-11 w-full rounded-2xl px-3 text-xs font-semibold ${tactile(false)}`}
          >
            Sign out
          </button>
        </div>
      </aside>

      <div className="h-dvh min-w-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 lg:px-12 lg:py-10">{children}</div>
      </div>
    </div>
  );
}

export function AccountNav(props: {
  name: string;
  email: string;
  imageUrl?: string;
  creditCents: number;
  isStaff: boolean;
  children: React.ReactNode;
}) {
  return (
    <Suspense>
      <ShellInner {...props} />
    </Suspense>
  );
}
