"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

const links = [
  ["Orders", "orders"],
  ["Newsletter", "newsletter"],
  ["Messages", "messages"],
  ["Reviews", "reviews"],
  ["Profile", "profile"],
] as const;

function Nav() {
  const section = useSearchParams().get("section") ?? "orders";
  return (
    <nav className="mb-8 flex gap-2 overflow-x-auto pb-1">
      {links.map(([label, id]) => (
        <Link
          key={id}
          href={id === "orders" ? "/account" : `/account?section=${id}`}
          className={`shrink-0 rounded-full px-4 py-2 text-sm ${section === id ? "bg-ink text-white" : "bg-bone text-ink/75"}`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function AccountNav() {
  return (
    <Suspense>
      <Nav />
    </Suspense>
  );
}
