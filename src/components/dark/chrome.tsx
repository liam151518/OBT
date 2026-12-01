import Link from "next/link";

export function DarkBar({
  backHref,
  backLabel,
  section,
  count,
}: {
  backHref: string;
  backLabel: string;
  section: string;
  count: number;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#262626] bg-[#0A0A0A] px-4 text-white">
      <Link href={backHref} className="text-sm text-white/80">
        {backLabel}
      </Link>
      <img src="/obt-wordmark-white.svg" alt="One Body Temple" className="h-6 w-auto" />
      <div className="flex items-center gap-4 text-sm">
        <span>{section}</span>
        <Link href="/cart" className="tabular-nums">
          Bag {count}
        </Link>
      </div>
    </header>
  );
}
