"use client";

import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BuyingHeader } from "@/components/buying/buying-chrome";
import { useCartLines } from "@/lib/cart-store";
import { DELIVERY_COPY, orderSummary, packTier, pieceCount, type DeliveryMethod } from "@/lib/order-summary";
import { formatCents } from "@/lib/format";

const PROVINCES = ["Gauteng", "Western Cape", "KwaZulu-Natal", "Eastern Cape", "Free State", "Mpumalanga", "Limpopo", "North West", "Northern Cape"];

type Suggestion = { label: string; line: string; city: string; province: string; postalCode: string };

export default function CheckoutPage() {
  const lines = useCartLines();
  const { user } = useUser();
  const [method, setMethod] = useState<DeliveryMethod>("standard");
  const [pendingFounder, setPendingFounder] = useState(false);
  const [address, setAddress] = useState({ name: "", phone: "", line: "", city: "", province: "Gauteng", postalCode: "" });
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [closed, setClosed] = useState(false);
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState(0);
  const [kind, setKind] = useState<"affiliate" | "broadcast" | null>(null);
  const [keep, setKeep] = useState(false);
  const [creditCents, setCreditCents] = useState(0);
  const [ready, setReady] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const summary = orderSummary({
    lines,
    deliveryMethod: method,
    codePercent: percent,
    codeKind: kind,
    keepOfferActive: keep,
    creditCents,
  });

  useEffect(() => {
    const saved = window.sessionStorage.getItem("obt.promo");
    if (saved) {
      const promo = JSON.parse(saved) as { code?: string; percent?: number; kind?: "affiliate" | "broadcast" };
      setCode(promo.code ?? "");
      setPercent(promo.percent ?? 0);
      setKind(promo.kind ?? null);
    }
    void fetch("/api/checkout/context")
      .then((response) => response.json())
      .then((data: { keepOfferActive?: boolean; creditCents?: number; profile?: { name?: string; phone?: string; address?: { line: string; city: string; province: string; postalCode: string } } | null }) => {
        setKeep(Boolean(data.keepOfferActive));
        setCreditCents(data.creditCents ?? 0);
        if (data.profile) {
          setAddress((current) => ({
            name: data.profile?.name || current.name,
            phone: data.profile?.phone || current.phone,
            line: data.profile?.address?.line || current.line,
            city: data.profile?.address?.city || current.city,
            province: data.profile?.address?.province || current.province,
            postalCode: data.profile?.address?.postalCode || current.postalCode,
          }));
          if (data.profile.address?.line) setQuery(data.profile.address.line);
        }
        setReady(true);
      })
      .catch(() => setReady(true));
  }, []);

  useEffect(() => {
    if (closed || query.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    const handle = setTimeout(async () => {
      const response = await fetch(`/api/address-search?q=${encodeURIComponent(query)}`);
      setSuggestions(await response.json());
    }, 250);
    return () => clearTimeout(handle);
  }, [query, closed]);

  async function pay() {
    if (!address.name.trim() || !address.phone.trim() || !address.line.trim() || !address.city.trim() || !address.postalCode.trim()) {
      setError("Fill in your name, phone, street, city, and postal code.");
      return;
    }
    setError("");
    setPaying(true);
    const response = await fetch("/api/checkout/stitch", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        lines,
        method,
        address,
        email: user?.primaryEmailAddress?.emailAddress ?? "",
        userId: user?.id,
        code,
      }),
    });
    const data = (await response.json()) as { url?: string; error?: string };
    if (data.url) window.location.href = data.url;
    else {
      setPaying(false);
      setError(data.error || "Payment could not start. Try again.");
    }
  }

  if (lines.length === 0) {
    return (
      <>
        <BuyingHeader step="checkout" count={0} />
        <main className="mx-auto max-w-xl px-4 py-16">
          <h1 className="font-serif text-5xl tracking-tight">Nothing to check out.</h1>
          <p className="mt-4 text-ink/70">Add a piece to the bag before choosing delivery.</p>
          <Link href="/shop" className="mt-8 inline-flex h-12 items-center rounded-full bg-ink px-6 text-sm font-medium text-white">
            Explore the collection
          </Link>
        </main>
      </>
    );
  }

  return (
    <>
      <BuyingHeader step="checkout" count={pieceCount(lines)} />
      <main className="mx-auto grid max-w-6xl gap-12 px-4 py-10 sm:px-8 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="space-y-10">
          <div>
            <h1 className="font-serif text-5xl tracking-tight">Checkout</h1>
            <h2 className="mt-8 font-serif text-2xl tracking-tight">Contact and address</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Full name" value={address.name} onChange={(value) => setAddress({ ...address, name: value })} />
              <Field label="Phone number" value={address.phone} onChange={(value) => setAddress({ ...address, phone: value })} />
              <div className="relative sm:col-span-2">
                <Field
                  label="Street address"
                  value={query || address.line}
                  onChange={(value) => {
                    setClosed(false);
                    setQuery(value);
                    setAddress({ ...address, line: value });
                  }}
                />
                {suggestions.length > 0 ? (
                  <ul className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_16px_40px_rgba(14,14,14,0.12)]">
                    {suggestions.map((item) => (
                      <li key={item.label}>
                        <button
                          type="button"
                          className="w-full px-4 py-3 text-left text-sm hover:bg-bone"
                          onClick={() => {
                            setAddress({ ...address, line: item.line, city: item.city, province: item.province || address.province, postalCode: item.postalCode });
                            setQuery(item.line);
                            setClosed(true);
                            setSuggestions([]);
                          }}
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <Field label="City" value={address.city} onChange={(value) => setAddress({ ...address, city: value })} />
              <label className="block text-sm">
                Province
                <select value={address.province} onChange={(event) => setAddress({ ...address, province: event.target.value })} className="mt-1 h-12 w-full rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink">
                  {PROVINCES.map((province) => (
                    <option key={province}>{province}</option>
                  ))}
                </select>
              </label>
              <Field label="Postal code" value={address.postalCode} onChange={(value) => setAddress({ ...address, postalCode: value })} />
            </div>
          </div>
          <div>
            <h2 className="font-serif text-2xl tracking-tight">Delivery</h2>
            <div className="mt-5 grid gap-3">
              {(["standard", "insured", "founder"] as const).map((item) => {
                const shipping = orderSummary({ lines, deliveryMethod: item, codePercent: percent, codeKind: kind, keepOfferActive: keep, creditCents }).shippingCents;
                const selected = method === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => (item === "founder" ? setPendingFounder(true) : setMethod(item))}
                    className={`flex items-start gap-4 rounded-3xl border p-4 text-left ${selected ? "border-ink bg-bone" : "border-black/10 bg-white"}`}
                  >
                    <span className={`mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${selected ? "border-ink" : "border-black/30"}`}>
                      {selected ? <span className="h-2 w-2 rounded-full bg-ink" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="capitalize">{item}</span>
                        <span className="tabular-nums">{shipping === 0 ? "Free" : formatCents(shipping)}</span>
                      </span>
                      <span className="mt-1 block text-sm leading-6 text-ink/65">{DELIVERY_COPY[item]}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
        <aside className="h-fit rounded-3xl bg-bone p-7 sm:p-8 lg:sticky lg:top-8">
          <h2 className="font-serif text-3xl tracking-tight">Your order</h2>
          <ul className="mt-6 space-y-4">
            {summary.lines.map((line) => (
              <li key={line.id ?? `${line.slug}-${line.size}-${line.packSize}`} className="flex gap-3">
                {line.image ? <img src={line.image} alt="" className="h-20 w-16 bg-white object-contain" /> : <span className="h-20 w-16 bg-white" />}
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{line.name}</span>
                  <span className="mt-1 block text-sm text-ink/60">
                    {line.color} · {line.size}
                    {line.founderPack ? " · Founder's Pack" : line.packSize > 1 ? ` · ${packTier(line.packSize).label}` : ""} × {line.qty * line.packSize}
                  </span>
                </span>
                <span className="text-sm tabular-nums">{formatCents(line.lineTotalCents)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-2 border-t border-black/10 pt-4 text-sm tabular-nums">
            <div className="flex justify-between"><dt>Goods</dt><dd>{formatCents(summary.goodsCents)}</dd></div>
            {summary.discountCents > 0 ? <div className="flex justify-between"><dt>Discount</dt><dd>−{formatCents(summary.discountCents)}</dd></div> : null}
            {summary.creditSpentCents > 0 ? <div className="flex justify-between"><dt>Store credit</dt><dd>−{formatCents(summary.creditSpentCents)}</dd></div> : null}
            <div className="flex justify-between"><dt>Delivery</dt><dd>{summary.shippingCents === 0 ? "Free" : formatCents(summary.shippingCents)}</dd></div>
          </dl>
          <div className="mt-4 flex items-baseline justify-between">
            <span>Total</span>
            <span className="font-serif text-2xl tabular-nums">{formatCents(summary.totalCents)}</span>
          </div>
          <p className="mt-1 text-xs text-ink/55">Tax included</p>
          {error ? <p className="mt-3 text-sm text-ember">{error}</p> : null}
          <button type="button" onClick={pay} disabled={!ready || paying} className="mt-5 h-12 w-full rounded-full bg-ink text-sm font-medium text-white disabled:opacity-40">
            {paying ? "Starting payment…" : `Pay ${formatCents(summary.totalCents)}`}
          </button>
        </aside>
      </main>
      {pendingFounder ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4">
          <div className="max-w-md rounded-3xl bg-bone p-7 text-ink">
            <h2 className="font-serif text-3xl tracking-tight">Founder delivery</h2>
            <p className="mt-3 text-sm leading-6 text-ink/80">
              R2,500. A founder brings the order in South Africa within 30 days and sits down for a coffee. If the visit cannot be kept, the founder fee is refunded and the order ships by the courier you choose.
            </p>
            <div className="mt-6 flex gap-3">
              <button type="button" className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white" onClick={() => { setMethod("founder"); setPendingFounder(false); }}>
                Accept
              </button>
              <button type="button" className="rounded-full border border-black/15 px-5 py-2.5 text-sm" onClick={() => setPendingFounder(false)}>
                Keep previous
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm">
      {label}
      <input value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 h-12 w-full rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
    </label>
  );
}
