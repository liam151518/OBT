import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import { Suspense } from "react";

const links = [
  ["Orders", "/account"],
  ["Newsletter", "/account?section=newsletter"],
  ["Messages", "/account?section=messages"],
  ["Reviews", "/account?section=reviews"],
  ["Profile", "/account?section=profile"],
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="dark-room min-h-screen bg-[#0A0A0A] text-white">
      <div className="grid min-h-screen lg:grid-cols-[220px_1fr]">
        <aside className="hidden border-r border-[#262626] bg-[#101010] p-4 lg:block">
          <img src="/obt-wordmark-white.svg" alt="" className="h-6 w-auto" />
          <nav className="mt-8 grid gap-2 text-sm">
            {links.map(([label, href]) => (
              <Link key={href} href={href}>{label}</Link>
            ))}
            <Link href="/shop">Shop</Link>
            <Link href="/cart">Bag</Link>
            <Suspense><Show when="signed-in"><UserButton /></Show></Suspense>
          </nav>
        </aside>
        <div>{children}</div>
      </div>
      <nav className="fixed inset-x-0 bottom-0 flex justify-around border-t border-[#262626] bg-[#101010] py-3 text-xs lg:hidden">
        {links.map(([label, href]) => (
          <Link key={href} href={href}>{label}</Link>
        ))}
      </nav>
    </div>
  );
}
