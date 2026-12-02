import { FOUNDER_NOTE } from "@/lib/order-summary";

export function FounderCertificate({
  reference,
  product,
  size,
  colors,
  holder,
}: {
  reference: string;
  product: string;
  size: string;
  colors: string;
  holder?: string;
}) {
  return (
    <section className="mt-8 rounded-3xl border border-black/10 bg-bone p-7 sm:p-10">
      <img src="/obt-wordmark-black.svg" alt="" className="h-8 w-auto" />
      <p className="mt-6 text-[11px] uppercase tracking-[0.18em] text-ember">Founder&apos;s certificate</p>
      <h2 className="mt-2 font-serif text-4xl tracking-tight">Keep this number.</h2>
      <p className="mt-4 font-serif text-3xl tabular-nums">{reference}</p>
      <p className="mt-4 max-w-md text-sm leading-6 text-ink/75">{FOUNDER_NOTE}</p>
      <p className="mt-6 text-sm">
        {product} · {size}
      </p>
      <p className="mt-1 text-sm text-ink/70">{colors}</p>
      {holder ? <p className="mt-4 text-sm">Held for {holder}</p> : null}
    </section>
  );
}
