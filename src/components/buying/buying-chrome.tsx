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
      : { href: "/shop", label: step === "bag" ? "Continue shopping" : "Shop" };
  const active = STEPS.findIndex((item) => item.key === step);

  return (
    <header className="border-b border-black/10 bg-white">
      <div className="mx-auto grid h-[4.5rem] max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-8">
        <Link href={back.href} className="text-sm underline decoration-black/30 underline-offset-4 hover:decoration-ink">
          {back.label}
        </Link>
        <Link href="/" aria-label="One Body Temple" className="justify-self-center">
          <img src="/obt-wordmark-black.svg" alt="" className="h-7 w-auto sm:h-8" />
        </Link>
        <p className="justify-self-end text-right text-[11px] uppercase tracking-[0.16em] text-ink/55">
          <span className="hidden sm:inline">
            {STEPS.map((item, index) => (
              <span key={item.key} className={index === active ? "text-ink" : ""}>
                {index > 0 ? " · " : ""}
                {String(index + 1).padStart(2, "0")} {item.label}
              </span>
            ))}
          </span>
          <span className="sm:hidden">
            {String(active + 1).padStart(2, "0")} {STEPS[active]?.label}
          </span>
          {typeof count === "number" ? <span className="tabular-nums"> · {count}</span> : null}
        </p>
      </div>
    </header>
  );
}
