"use client";

import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BuyingHeader } from "@/components/buying/buying-chrome";
import { SelectMenu } from "@/components/desk/ui/primitives";
import { readCapturedCampaign, trackShopEvent } from "@/lib/analytics-client";
import { useCartLines } from "@/lib/cart-store";
import { formatCents } from "@/lib/format";
import { DELIVERY_COPY, orderSummary, packTier, pieceCount, type DeliveryMethod } from "@/lib/order-summary";

const PROVINCES = [
  "Gauteng",
  "Western Cape",
  "KwaZulu-Natal",
  "Eastern Cape",
  "Free State",
  "Mpumalanga",
  "Limpopo",
  "North West",
  "Northern Cape",
];

type Suggestion = { label: string; line: string; city: string; province: string; postalCode: string };

function ShippingIcon({ method }: { method: DeliveryMethod }) {
  const cls = "h-5 w-5 shrink-0";
  if (method === "standard") {
    return (
      <svg viewBox="0 0 20 20" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="2" y="5" width="11" height="9" rx="1.5" />
        <path d="M13 8h3l2 3v3h-5V8Z" strokeLinejoin="round" />
        <circle cx="5.5" cy="15" r="1.5" />
        <circle cx="15" cy="15" r="1.5" />
      </svg>
    );
  }
  if (method === "insured") {
    return (
      <svg viewBox="0 0 20 20" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M10 2.5 4 5v4.5c0 4 2.5 6.8 6 8 3.5-1.2 6-4 6-8V5l-6-2.5Z" strokeLinejoin="round" />
        <path d="m7.5 10 1.8 1.8 3.4-3.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" className={cls} fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 7h9v4.5a4.5 4.5 0 0 1-9 0V7Z" />
      <path d="M13 8h1.5a2 2 0 0 1 0 4H13M3 16.5h11" strokeLinecap="round" />
    </svg>
  );
}

export default function CheckoutPage() {
  const lines = useCartLines();
  const { user } = useUser();
  const [method, setMethod] = useState<DeliveryMethod>("standard");
  const [pendingFounder, setPendingFounder] = useState(false);
  const [address, setAddress] = useState({
    name: "",
    phone: "",
    line: "",
    city: "",
    province: "Gauteng",
    postalCode: "",
  });
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [closed, setClosed] = useState(true);
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState(0);
  const [kind, setKind] = useState<"affiliate" | "broadcast" | null>(null);
  const [keep, setKeep] = useState(false);
  const [creditCents, setCreditCents] = useState(0);
  const [stitchTestMode, setStitchTestMode] = useState(false);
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
    trackShopEvent("checkout_started", { pieces: pieceCount(lines) });
    const saved = window.sessionStorage.getItem("obt.promo");
    if (saved) {
      try {
        const promo = JSON.parse(saved) as { code?: string; percent?: number; kind?: "affiliate" | "broadcast" };
        setCode(promo.code ?? "");
        setPercent(promo.percent ?? 0);
        setKind(promo.kind ?? null);
      } catch {
        // ignore
      }
    }

    type AddrSource = {
      name?: string;
      phone?: string;
      address?: { line: string; city: string; province: string; postalCode: string } | null;
    } | null;

    void fetch("/api/checkout/context")
      .then((response) => response.json())
      .then(
        (data: {
          keepOfferActive?: boolean;
          creditCents?: number;
          profile?: AddrSource;
          lastOrder?: AddrSource;
          stitchTestMode?: boolean;
        }) => {
          setKeep(Boolean(data.keepOfferActive));
          setCreditCents(data.creditCents ?? 0);
          setStitchTestMode(Boolean(data.stitchTestMode));

          // Prefill from saved profile address first, then fallback to last order
          const preferred = data.profile?.address?.line ? data.profile : (data.lastOrder ?? data.profile);
          if (preferred) {
            const nextLine = preferred.address?.line || "";
            setAddress((current) => ({
              name: data.profile?.name || preferred.name || current.name,
              phone: data.profile?.phone || preferred.phone || current.phone,
              line: nextLine || current.line,
              city: preferred.address?.city || current.city,
              province: preferred.address?.province || current.province,
              postalCode: preferred.address?.postalCode || current.postalCode,
            }));
            if (nextLine) {
              setQuery(nextLine);
              setClosed(true);
            }
          }
          setReady(true);
        },
      )
      .catch(() => setReady(true));
  }, []);

  useEffect(() => {
    if (closed || query.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    const handle = setTimeout(async () => {
      try {
        const response = await fetch(`/api/address-search?q=${encodeURIComponent(query)}`);
        const items = (await response.json()) as Suggestion[];
        setSuggestions(items);
        setHighlightIdx(0);
      } catch {
        setSuggestions([]);
      }
    }, 240);
    return () => clearTimeout(handle);
  }, [query, closed]);

  const pickSuggestion = (item: Suggestion) => {
    setAddress((curr) => ({
      ...curr,
      line: item.line,
      city: item.city,
      province: PROVINCES.includes(item.province) ? item.province : curr.province,
      postalCode: item.postalCode || curr.postalCode,
    }));
    setQuery(item.line);
    setClosed(true);
    setSuggestions([]);
  };

  async function pay() {
    if (
      !address.name.trim() ||
      !address.phone.trim() ||
      !address.line.trim() ||
      !address.city.trim() ||
      !address.postalCode.trim()
    ) {
      setError("Complete your name, phone, street, city, and postal code.");
      return;
    }
    setError("");
    setPaying(true);
    const campaign = readCapturedCampaign();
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
        campaign,
      }),
    });
    const data = (await response.json()) as { url?: string; reference?: string; error?: string };
    if (data.url) {
      trackShopEvent("order_created", {
        reference: data.reference,
        totalCents: summary.totalCents,
        deliveryMethod: method,
      });
      window.location.href = data.url;
    } else {
      setPaying(false);
      setError(data.error || "Payment could not start. Try again.");
    }
  }

  if (lines.length === 0) {
    return (
      <>
        <BuyingHeader step="checkout" count={0} />
        <main className="mx-auto max-w-xl px-4 py-16">
          <h1 className="font-serif text-5xl tracking-tight">Empty bag</h1>
          <Link
            href="/shop"
            className="mt-6 inline-flex h-11 items-center rounded-xl bg-ember px-6 text-sm font-medium text-white"
          >
            Explore the range
          </Link>
        </main>
      </>
    );
  }

  return (
    <>
      <BuyingHeader step="checkout" count={pieceCount(lines)} />
      <main className="mx-auto grid max-w-6xl items-start gap-12 px-4 py-10 sm:px-8 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="space-y-10">
          <div>
            <h1 className="font-serif text-5xl tracking-tight">Checkout</h1>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <Field
                label="Full name"
                value={address.name}
                autoComplete="name"
                onChange={(value) => setAddress({ ...address, name: value })}
              />
              <Field
                label="Phone number"
                value={address.phone}
                autoComplete="tel"
                onChange={(value) => setAddress({ ...address, phone: value })}
              />

              <div className="relative sm:col-span-2">
                <label className="block text-sm font-medium text-ink">
                  Street address
                  <input
                    value={query || address.line}
                    autoComplete="off"
                    placeholder="Start typing a South African street address…"
                    onChange={(e) => {
                      const val = e.target.value;
                      setClosed(false);
                      setQuery(val);
                      setAddress({ ...address, line: val });
                    }}
                    onKeyDown={(e) => {
                      if (suggestions.length === 0) return;
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        setHighlightIdx((i) => (i + 1) % suggestions.length);
                      } else if (e.key === "ArrowUp") {
                        e.preventDefault();
                        setHighlightIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
                      } else if (e.key === "Enter" && suggestions[highlightIdx]) {
                        e.preventDefault();
                        pickSuggestion(suggestions[highlightIdx]);
                      } else if (e.key === "Escape") {
                        setClosed(true);
                        setSuggestions([]);
                      }
                    }}
                    className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm outline-none transition focus:border-ember focus:ring-2 focus:ring-ember/25"
                  />
                </label>

                {!closed && suggestions.length > 0 ? (
                  <ul
                    role="listbox"
                    className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-black/15 bg-white py-1 shadow-[0_16px_40px_rgba(14,14,14,0.14)]"
                  >
                    {suggestions.map((item, idx) => (
                      <li key={item.label} role="option" aria-selected={idx === highlightIdx}>
                        <button
                          type="button"
                          onMouseEnter={() => setHighlightIdx(idx)}
                          onClick={() => pickSuggestion(item)}
                          className={`w-full px-3.5 py-2.5 text-left text-sm ${
                            idx === highlightIdx ? "bg-bone text-ink" : "text-ink/85"
                          }`}
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <Field
                label="City"
                value={address.city}
                autoComplete="address-level2"
                onChange={(value) => setAddress({ ...address, city: value })}
              />

              <div className="block text-sm font-medium text-ink">
                <span className="mb-1.5 block">Province</span>
                <SelectMenu
                  variant="store"
                  ariaLabel="Province"
                  value={address.province}
                  onChange={(prov) => setAddress({ ...address, province: prov })}
                  options={PROVINCES.map((p) => ({ value: p, label: p }))}
                />
              </div>

              <Field
                label="Postal code"
                value={address.postalCode}
                autoComplete="postal-code"
                onChange={(value) => setAddress({ ...address, postalCode: value })}
              />
            </div>
          </div>

          <div>
            <h2 className="font-serif text-2xl tracking-tight">Delivery</h2>
            <div className="mt-4 grid gap-3">
              {(["standard", "insured", "founder"] as const).map((item) => {
                const shipping = orderSummary({
                  lines,
                  deliveryMethod: item,
                  codePercent: percent,
                  codeKind: kind,
                  keepOfferActive: keep,
                  creditCents,
                }).shippingCents;
                const selected = method === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => (item === "founder" ? setPendingFounder(true) : setMethod(item))}
                    className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
                      selected
                        ? "border-ember bg-bone ring-1 ring-ember"
                        : "border-black/12 bg-white hover:border-black/25"
                    }`}
                  >
                    <span className={`mt-0.5 ${selected ? "text-ember" : "text-ink/65"}`}>
                      <ShippingIcon method={item} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="font-medium capitalize text-ink">{item}</span>
                        <span className="tabular font-semibold text-ink">
                          {shipping === 0 ? "Free" : formatCents(shipping)}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-sm leading-6 text-ink/65">
                        {DELIVERY_COPY[item]}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <aside className="h-fit rounded-2xl border border-black/10 bg-bone p-6 sm:p-7 lg:sticky lg:top-24">
          <h2 className="font-serif text-3xl tracking-tight">Invoice</h2>

          <ul className="mt-5 divide-y divide-black/10">
            {summary.lines.map((line) => (
              <li
                key={line.id ?? `${line.slug}-${line.size}-${line.packSize}`}
                className="flex items-center gap-3.5 py-3.5 first:pt-0"
              >
                {line.image ? (
                  <img
                    src={line.image}
                    alt=""
                    className="h-20 w-16 shrink-0 rounded-lg border border-black/10 bg-white object-contain p-1"
                  />
                ) : (
                  <span className="h-20 w-16 shrink-0 rounded-lg bg-white" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{line.name}</span>
                  <span className="mt-0.5 block text-xs text-ink/60">
                    {line.color} · {line.size}
                    {line.founderPack
                      ? " · Founder's Pack"
                      : line.packSize > 1
                        ? ` · ${packTier(line.packSize).label}`
                        : ""}{" "}
                    × {line.qty * line.packSize}
                  </span>
                </span>
                <span className="tabular text-sm font-semibold">{formatCents(line.lineTotalCents)}</span>
              </li>
            ))}
          </ul>

          <dl className="tabular mt-4 space-y-2 border-t border-black/10 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink/70">Goods (shelf)</dt>
              <dd>{formatCents(summary.shelfGoodsCents)}</dd>
            </div>
            {summary.packSavingsCents > 0 ? (
              <div className="flex justify-between">
                <dt className="text-ink/70">Pack saving</dt>
                <dd className="font-medium text-ember">-{formatCents(summary.packSavingsCents)}</dd>
              </div>
            ) : null}
            {summary.discountCents > 0 ? (
              <div className="flex justify-between">
                <dt className="text-ink/70">
                  {summary.discountKind === "keep_offer"
                    ? "Keep-offer (5%)"
                    : `Code (${code})`}
                </dt>
                <dd className="font-medium text-ember">-{formatCents(summary.discountCents)}</dd>
              </div>
            ) : null}
            {summary.creditSpentCents > 0 ? (
              <div className="flex justify-between">
                <dt className="text-ink/70">Store credit</dt>
                <dd className="font-medium text-ember">-{formatCents(summary.creditSpentCents)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt className="text-ink/70">Delivery ({method})</dt>
              <dd>{summary.shippingCents === 0 ? "Free" : formatCents(summary.shippingCents)}</dd>
            </div>
          </dl>

          <div className="mt-4 flex items-baseline justify-between border-t border-black/10 pt-4">
            <span className="font-medium">Total</span>
            <span className="font-serif text-2xl tabular">{formatCents(summary.totalCents)}</span>
          </div>
          <p className="mt-1 text-xs text-ink/55">Tax included</p>

          {summary.earnedCreditCents > 0 ? (
            <p className="tabular mt-3 rounded-xl bg-white px-3.5 py-2 text-xs font-medium text-ink ring-1 ring-black/10">
              This order earns {formatCents(summary.earnedCreditCents)} next-order credit (valid 90 days).
            </p>
          ) : null}

          {error ? <p className="mt-3 text-sm font-medium text-ember">{error}</p> : null}

          <button
            type="button"
            onClick={pay}
            disabled={!ready || paying}
            className="mt-5 h-11 w-full rounded-xl bg-ember text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-40"
          >
            {paying ? "Connecting to Stitch…" : `Pay ${formatCents(summary.totalCents)}`}
          </button>

          {stitchTestMode ? (
            <p className="mt-3 text-center text-[11.5px] text-ink/50">
              Sandbox mode active while live Stitch keys are pending.
            </p>
          ) : null}
        </aside>
      </main>

      {pendingFounder ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/55 p-4">
          <div className="max-w-md rounded-2xl border border-black/10 bg-white p-7 text-ink shadow-2xl">
            <h2 className="font-serif text-3xl tracking-tight">Founder delivery</h2>
            <p className="mt-3 text-sm leading-6 text-ink/80">
              R2,500. Arranged after payment, in South Africa, within 30 days. A founder brings the order in person and sits down for a coffee. If the visit cannot be kept, the R2,500 founder fee is refunded and the order ships by the courier you choose.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                className="h-10 rounded-xl bg-ember px-5 text-sm font-semibold text-white"
                onClick={() => {
                  setMethod("founder");
                  setPendingFounder(false);
                }}
              >
                Accept R2,500 visit
              </button>
              <button
                type="button"
                className="h-10 rounded-xl border border-black/15 px-5 text-sm font-medium"
                onClick={() => setPendingFounder(false)}
              >
                Keep {method}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function Field({
  label,
  value,
  autoComplete,
  onChange,
}: {
  label: string;
  value: string;
  autoComplete?: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      <input
        value={value}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm font-normal outline-none transition focus:border-ember focus:ring-2 focus:ring-ember/25"
      />
    </label>
  );
}
