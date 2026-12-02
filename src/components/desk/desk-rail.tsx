"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

export type RailItem = {
  href: string;
  label: string;
  icon: "overview" | "orders" | "customers" | "support" | "reviews" | "pricing" | "affiliates" | "payouts" | "banners";
  badgeKey?: string;
};

export type RailGroup = {
  label: string;
  items: RailItem[];
};

const STORAGE_KEY = "obt.desk.rail";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("obt-desk-rail", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("obt-desk-rail", listener);
  };
}

function RailIcon({ name }: { name: RailItem["icon"] }) {
  const cls = "h-4 w-4 shrink-0";
  switch (name) {
    case "overview":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="2" width="5" height="5" rx="1" />
          <rect x="9" y="2" width="5" height="5" rx="1" />
          <rect x="2" y="9" width="5" height="5" rx="1" />
          <rect x="9" y="9" width="5" height="5" rx="1" />
        </svg>
      );
    case "orders":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2.5 5.5 8 2.5l5.5 3v5L8 13.5l-5.5-3v-5Z" />
          <path d="M2.5 5.5 8 8.5l5.5-3M8 8.5v5" />
        </svg>
      );
    case "customers":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="8" cy="5.2" r="2.6" />
          <path d="M3 13.5c0-2.5 2.2-4.2 5-4.2s5 1.7 5 4.2" strokeLinecap="round" />
        </svg>
      );
    case "support":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2.5 3.5h11v7.5H6l-3.5 2.5v-10Z" strokeLinejoin="round" />
        </svg>
      );
    case "reviews":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="m8 2.2 1.7 3.6 4 .5-2.9 2.8.7 4-3.5-1.9-3.5 1.9.7-4-2.9-2.8 4-.5L8 2.2Z" strokeLinejoin="round" />
        </svg>
      );
    case "pricing":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2.5 8.5V3h5.5l5.5 5.5-5.5 5.5-5.5-5.5Z" strokeLinejoin="round" />
          <circle cx="5.5" cy="5.5" r="1" fill="currentColor" />
        </svg>
      );
    case "affiliates":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="5" cy="8" r="2.2" />
          <circle cx="11.5" cy="4.5" r="2" />
          <circle cx="11.5" cy="11.5" r="2" />
          <path d="m7 7 2.6-1.5M7 9l2.6 1.5" />
        </svg>
      );
    case "payouts":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="4" width="12" height="8" rx="1.5" />
          <circle cx="8" cy="8" r="1.8" />
        </svg>
      );
    case "banners":
      return (
        <svg viewBox="0 0 16 16" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="3.5" width="12" height="4" rx="1" />
          <path d="M2 10.5h8M2 13h5" strokeLinecap="round" />
        </svg>
      );
  }
}

export function DeskChromeClient({
  groups,
  badges,
  email,
  children,
}: {
  groups: RailGroup[];
  badges: Record<string, number>;
  email: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const collapsed = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(STORAGE_KEY) === "1",
    () => false,
  );

  const toggleCollapsed = () => {
    window.localStorage.setItem(STORAGE_KEY, collapsed ? "0" : "1");
    window.dispatchEvent(new Event("obt-desk-rail"));
  };

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin" || pathname === "/design-preview";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderNav = (forMobile: boolean) => (
    <nav className="flex flex-1 flex-col gap-5 px-2.5 py-4" aria-label="Operations navigation">
      {groups.map((group) => (
        <div key={group.label}>
          {collapsed && !forMobile ? (
            <div className="mx-auto mb-2 h-px w-6 bg-[#262626]" />
          ) : (
            <p className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/40">
              {group.label}
            </p>
          )}
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(item.href);
              const badgeVal = item.badgeKey ? (badges[item.badgeKey] ?? 0) : 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed && !forMobile ? item.label : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`group relative flex items-center justify-between rounded-[8px] px-2.5 py-2 text-[13px] font-medium transition-colors ${
                    active
                      ? "bg-[#1F1F1F] text-white"
                      : "text-white/70 hover:bg-[#191919] hover:text-white"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className={active ? "text-[#C2410C]" : "text-white/55 group-hover:text-white/85"}>
                      <RailIcon name={item.icon} />
                    </span>
                    {collapsed && !forMobile ? null : <span className="truncate">{item.label}</span>}
                  </span>
                  {badgeVal > 0 ? (
                    collapsed && !forMobile ? (
                      <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#C2410C]" />
                    ) : (
                      <span className="tabular rounded-full bg-[#C2410C] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
                        {badgeVal}
                      </span>
                    )
                  ) : null}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="desk min-h-screen bg-[#FAFAF8] text-[#161616]">
      {/* Sticky 56px dark top bar */}
      <header className="desk-print-hide sticky top-0 z-30 flex h-[56px] items-center justify-between border-b border-[#262626] bg-[#0F0F0F] px-4 text-white sm:px-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Toggle operations menu"
            onClick={() => setMobileOpen((o) => !o)}
            className="grid h-8 w-8 place-items-center rounded-[8px] border border-[#262626] text-white/80 hover:bg-[#1A1A1A] lg:hidden"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" strokeLinecap="round" />
            </svg>
          </button>
          <Link href="/admin" aria-label="One Body Temple Desk" className="flex items-center gap-2.5">
            <img src="/obt-wordmark-white.svg" alt="" className="h-6 w-auto" />
          </Link>
        </div>

        <div className="flex items-center gap-3 text-[12.5px]">
          {email ? <span className="hidden text-white/60 sm:inline">{email}</span> : null}
          <Link
            href="/"
            className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[#2E2E2E] bg-[#191919] px-3 font-medium text-white transition hover:border-[#3E3E3E] hover:bg-[#222222]"
          >
            <span>View site</span>
            <span aria-hidden>↗</span>
          </Link>
        </div>
      </header>

      {/* Mobile slide-over rail */}
      {mobileOpen ? (
        <div className="desk-print-hide fixed inset-0 z-40 bg-black/55 lg:hidden" onClick={() => setMobileOpen(false)}>
          <aside
            className="flex h-full w-[248px] flex-col border-r border-[#262626] bg-[#0F0F0F] text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-[56px] items-center justify-between border-b border-[#262626] px-4">
              <img src="/obt-wordmark-white.svg" alt="" className="h-5 w-auto" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-[6px] px-2 py-1 text-xs text-white/70 hover:text-white"
              >
                Close
              </button>
            </div>
            {renderNav(true)}
          </aside>
        </div>
      ) : null}

      {/* Desktop layout */}
      <div className="flex min-h-[calc(100vh-56px)]">
        <aside
          className={`desk-print-hide hidden shrink-0 flex-col border-r border-[#262626] bg-[#0F0F0F] text-white transition-[width] duration-150 lg:flex ${
            collapsed ? "w-[60px]" : "w-[236px]"
          }`}
        >
          <div className="sticky top-[56px] flex h-[calc(100vh-56px)] flex-col justify-between overflow-y-auto">
            {renderNav(false)}
            <div className="border-t border-[#262626] p-2">
              <button
                type="button"
                onClick={toggleCollapsed}
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                className="flex w-full items-center justify-center gap-2 rounded-[8px] px-2.5 py-2 text-[12px] text-white/60 transition hover:bg-[#191919] hover:text-white"
              >
                <svg
                  viewBox="0 0 16 16"
                  className={`h-3.5 w-3.5 transition-transform ${collapsed ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M10 3.5 5.5 8 10 12.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {collapsed ? null : <span>Collapse rail</span>}
              </button>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-7">{children}</div>
      </div>
    </div>
  );
}
