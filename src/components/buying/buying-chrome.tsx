import Link from "next/link";

const STEPS = [
  { key: "bag", label: "Bag" },
  { key: "checkout", label: "Checkout" },
  { key: "confirmation", label: "Done" },
] as const;

export function BuyingHeader({
  step,
  count,
}: {
  step: "bag" | "checkout" | "confirmation";
  count?: number;
}) {
  const back =
    step === "checkout"
      ? { href: "/cart", label: "Back to bag" }
      : { href: "/shop", label: step === "bag" ? "Shop" : "Back to shop" };
  const active = STEPS.findIndex((item) => item.key === step);

  return (
    <header className="sticky top-0 z-30 border-b border-black/10 bg-white/95 backdrop-blur-md">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-8">
        <Link
          href={back.href}
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-ink/75 transition hover:text-ink"
        >
          <span aria-hidden>←</span>
          <span>{back.label}</span>
        </Link>

        <Link href="/" aria-label="One Body Temple" className="justify-self-center">
          <img src="/obt-wordmark-black.svg" alt="" className="h-6 w-auto sm:h-7" />
        </Link>

        <div className="flex items-center justify-end gap-3 text-[11px] uppercase tracking-[0.15em] text-ink/55">
          <span className="hidden md:inline">
            {STEPS.map((item, index) => (
              <span key={item.key} className={index === active ? "font-semibold text-ink" : ""}>
                {index > 0 ? " · " : ""}
                {String(index + 1).padStart(2, "0")} {item.label}
              </span>
            ))}
          </span>
          <span className="md:hidden font-semibold text-ink">
            {String(active + 1).padStart(2, "0")} {STEPS[active]?.label}
          </span>
          {typeof count === "number" ? (
            <Link
              href="/cart"
              className="tabular inline-flex items-center rounded-full bg-bone px-2.5 py-1 text-[11px] font-semibold tracking-normal text-ink"
            >
              Bag {count}
            </Link>
          ) : null}
        </div>
      </div>
    </header>
  );
}
