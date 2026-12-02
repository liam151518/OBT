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
  { id: "newsletter", label: "Newsletter", icon: "note" },
  { id: "messages", label: "Messages", icon: "chat" },
  { id: "reviews", label: "Reviews", icon: "star" },
  { id: "profile", label: "Profile", icon: "user" },
] as const;

function SectionIcon({ kind }: { kind: (typeof SECTIONS)[number]["icon"] }) {
  const cls = "h-4 w-4 shrink-0";
  switch (kind) {
    case "box":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2.5 5.5 8 2.5l5.5 3v5L8 13.5l-5.5-3v-5Z" />
          <path d="M2.5 5.5 8 8.5l5.5-3M8 8.5v5" />
        </svg>
      );
    case "note":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="3" y="2.5" width="10" height="11" rx="1.5" />
          <path d="M5.5 6h5M5.5 8.5h5M5.5 11h3" strokeLinecap="round" />
        </svg>
      );
    case "chat":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2.5 3.5h11v7.5H6l-3.5 2.5v-10Z" strokeLinejoin="round" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="m8 2.2 1.7 3.6 4 .5-2.9 2.8.7 4-3.5-1.9-3.5 1.9.7-4-2.9-2.8 4-.5L8 2.2Z" strokeLinejoin="round" />
        </svg>
      );
    case "user":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="8" cy="5.2" r="2.6" />
          <path d="M3 13.5c0-2.5 2.2-4.2 5-4.2s5 1.7 5 4.2" strokeLinecap="round" />
        </svg>
      );
  }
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

  const currentSection = pathname.startsWith("/account/orders/")
    ? "orders"
    : (searchParams.get("section") ?? "orders");

  return (
    <div className="min-h-screen bg-white text-ink">
      {/* Mobile sticky top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-black/10 bg-white/95 px-4 backdrop-blur-md lg:hidden">
        <Link href="/shop" className="text-xs font-medium text-ink/75">
          ← Shop
        </Link>
        <Link href="/account" aria-label="One Body Temple">
          <img src="/obt-wordmark-black.svg" alt="" className="h-5 w-auto" />
        </Link>
        <div className="flex items-center gap-2.5 text-xs">
          {isStaff ? (
            <Link href="/admin" className="rounded-lg bg-ink px-2.5 py-1 font-medium text-white">
              Desk
            </Link>
          ) : null}
          <Link href="/cart" className="tabular rounded-lg bg-bone px-2.5 py-1 font-semibold">
            Bag {bagCount}
          </Link>
        </div>
      </header>

      <div className="flex min-h-screen">
        {/* Desktop left rail */}
        <aside className="hidden w-[256px] shrink-0 flex-col justify-between border-r border-black/10 bg-bone/65 p-5 lg:flex">
          <div className="space-y-7">
            <div className="flex items-center justify-between">
              <Link href="/" aria-label="One Body Temple">
                <img src="/obt-wordmark-black.svg" alt="" className="h-6 w-auto" />
              </Link>
              <Link href="/shop" className="text-xs font-medium text-ink/65 hover:text-ink">
                Shop ↗
              </Link>
            </div>

            {/* Identity & Store Credit */}
            <div className="rounded-2xl border border-black/10 bg-white p-3.5">
              <div className="flex items-center gap-3">
                {imageUrl ? (
                  <img src={imageUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
                ) : (
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-xs font-semibold text-white">
                    {(name || email || "OB").slice(0, 2).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{name || "Member"}</p>
                  <p className="truncate text-xs text-ink/55">{email}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-black/10 pt-2.5 text-xs">
                <span className="text-ink/65">Store credit</span>
                <span className="tabular font-semibold text-ember">{formatCents(creditCents)}</span>
              </div>
            </div>

            <nav className="space-y-1" aria-label="Account sections">
              {SECTIONS.map((sec) => {
                const active = currentSection === sec.id;
                const href = sec.id === "orders" ? "/account" : `/account?section=${sec.id}`;
                return (
                  <Link
                    key={sec.id}
                    href={href}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-ink text-white"
                        : "text-ink/75 hover:bg-white hover:text-ink"
                    }`}
                  >
                    <span className={active ? "text-ember" : "text-ink/55"}>
                      <SectionIcon kind={sec.icon} />
                    </span>
                    <span>{sec.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2 border-t border-black/10 pt-4 text-sm">
            {isStaff ? (
              <Link
                href="/admin"
                className="flex items-center justify-between rounded-xl bg-ink px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-black"
              >
                <span>Open The Desk</span>
                <span aria-hidden>↗</span>
              </Link>
            ) : null}

            <div className="flex items-center justify-between px-1 pt-1 text-xs">
              <Link href="/cart" className="tabular font-medium text-ink/75 hover:text-ink">
                Bag ({bagCount})
              </Link>
              <button
                type="button"
                onClick={() => void signOut({ redirectUrl: "/" })}
                className="font-medium text-ink/60 hover:text-ink"
              >
                Sign out
              </button>
            </div>
          </div>
        </aside>

        {/* Main viewport */}
        <div className="min-w-0 flex-1 px-4 py-8 pb-24 sm:px-8 lg:px-12 lg:py-10 lg:pb-12">
          <div className="mx-auto max-w-4xl">{children}</div>
        </div>
      </div>

      {/* Mobile bottom dock */}
      <nav
        aria-label="Account mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-black/10 bg-white/95 px-1 py-1.5 backdrop-blur-md lg:hidden"
      >
        {SECTIONS.map((sec) => {
          const active = currentSection === sec.id;
          const href = sec.id === "orders" ? "/account" : `/account?section=${sec.id}`;
          return (
            <Link
              key={sec.id}
              href={href}
              className={`flex flex-col items-center gap-1 rounded-lg py-1 text-[10.5px] font-medium ${
                active ? "text-ember" : "text-ink/60"
              }`}
            >
              <SectionIcon kind={sec.icon} />
              <span>{sec.label}</span>
            </Link>
          );
        })}
      </nav>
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
