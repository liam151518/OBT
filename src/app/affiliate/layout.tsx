import Link from "next/link";

export default function AffiliateLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="portal min-h-screen bg-[#FAFAF8] text-[#161616]">
      <header className="sticky top-0 z-30 flex h-[56px] items-center justify-between border-b border-[#262626] bg-[#0F0F0F] px-5 text-white">
        <div className="flex items-center gap-3">
          <Link href="/" aria-label="One Body Temple">
            <img src="/obt-wordmark-white.svg" alt="" className="h-6 w-auto" />
          </Link>
          <span className="rounded-[6px] bg-[#1F1F1F] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/75">
            Partner Portal
          </span>
        </div>
        <Link
          href="/shop"
          className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[#2E2E2E] bg-[#191919] px-3 text-[12.5px] font-medium text-white hover:bg-[#222222]"
        >
          <span>Shop</span>
          <span aria-hidden>↗</span>
        </Link>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</div>
    </div>
  );
}
