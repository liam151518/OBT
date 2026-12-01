import Link from "next/link";
import { ShopFrame } from "@/components/site/shop-frame";

const links = [
  ["Orders", "/account"],
  ["Newsletter", "/account?section=newsletter"],
  ["Messages", "/account?section=messages"],
  ["Reviews", "/account?section=reviews"],
  ["Profile", "/account?section=profile"],
];

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <ShopFrame>
      <div className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-6">
        <nav className="mb-8 flex gap-2 overflow-x-auto text-sm">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="shrink-0 rounded-full bg-bone px-4 py-2 text-ink">
              {label}
            </Link>
          ))}
        </nav>
        {children}
      </div>
    </ShopFrame>
  );
}
