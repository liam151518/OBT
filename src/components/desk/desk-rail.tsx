"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

type Group = { label: string; items: { href: string; label: string; badge?: string }[] };

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

export function DeskRail({ groups, badges }: { groups: Group[]; badges: Record<string, number> }) {
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem("obt.desk.rail") === "1",
    () => false,
  );
  return (
    <aside className={`desk-print-hide flex w-full gap-4 overflow-x-auto border-b border-black/10 bg-bone px-3 text-ink lg:block lg:w-[236px] lg:overflow-visible lg:border-b-0 lg:border-r lg:px-0 ${collapsed ? "lg:w-[60px]" : ""}`}>
      <button
        type="button"
        className="m-2 hidden text-xs lg:block"
        onClick={() => {
          window.localStorage.setItem("obt.desk.rail", collapsed ? "0" : "1");
          window.dispatchEvent(new Event("storage"));
        }}
      >
        {collapsed ? "»" : "«"}
      </button>
      {groups.map((group) => (
        <div key={group.label} className="flex shrink-0 items-center gap-2 py-2 lg:block lg:px-2 lg:py-3">
          {collapsed ? null : <p className="px-3 text-[11px] uppercase tracking-[0.18em] text-ink/50">{group.label}</p>}
          {group.items.map((item) => (
            <Link key={item.href} href={item.href} className={`mt-1 flex items-center justify-between rounded-full px-3 py-2 text-sm ${pathname === item.href ? "bg-white" : ""}`}>
              <span>{collapsed ? item.label.slice(0, 1) : item.label}</span>
              {!collapsed && item.badge && badges[item.badge] ? <span className="tabular-nums">{badges[item.badge]}</span> : null}
            </Link>
          ))}
        </div>
      ))}
    </aside>
  );
}
