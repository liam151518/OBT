"use client";

import { useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { useCartLines } from "@/lib/cart-store";
import { DELIVERY_COPY, orderSummary, type DeliveryMethod } from "@/lib/order-summary";
import { formatCents } from "@/lib/format";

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
  }

  return (
    <>
      <main className="mx-auto grid max-w-[1440px] gap-8 px-4 pb-16 sm:px-6 lg:grid-cols-2">
        <section>
          <h1 className="font-serif text-5xl tracking-tight">Checkout</h1>
          <div className="mt-6 grid gap-3">
            {(["name", "phone"] as const).map((field) => (
              <input
                key={field}
                placeholder={field}
                value={address[field]}
                onChange={(event) => setAddress({ ...address, [field]: event.target.value })}
                className="h-11 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink"
              />
            ))}
            <input
              placeholder="Street"
              value={query || address.line}
              onChange={(event) => {
                setClosed(false);
                setQuery(event.target.value);
                setAddress({ ...address, line: event.target.value });
              }}
              className="h-11 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink"
            />
            {suggestions.length > 0 ? (
              <ul className="overflow-hidden rounded-2xl bg-studio">
                {suggestions.map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left text-sm"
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
            <input placeholder="City" value={address.city} onChange={(event) => setAddress({ ...address, city: event.target.value })} className="h-11 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
            <input placeholder="Postal code" value={address.postalCode} onChange={(event) => setAddress({ ...address, postalCode: event.target.value })} className="h-11 rounded-full border border-black/10 bg-white px-4 outline-none focus:ring-2 focus:ring-ink" />
          </div>
          <div className="mt-6 grid gap-3">
            {(["standard", "insured", "founder"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => (item === "founder" ? setPendingFounder(true) : setMethod(item))}
                className={`rounded-2xl border p-4 text-left ${method === item ? "border-ink bg-bone" : "border-black/10 bg-white"}`}
              >
                <span className="capitalize">{item}</span>
                <span className="ml-3 tabular-nums">{formatCents(orderSummary({ lines, deliveryMethod: item, codePercent: percent, codeKind: kind, keepOfferActive: keep, creditCents }).shippingCents)}</span>
                <p className="text-sm text-ink/60">{DELIVERY_COPY[item]}</p>
              </button>
            ))}
          </div>
        </section>
        <aside className="h-fit rounded-3xl bg-bone p-6 lg:sticky lg:top-28">
          {summary.lines.map((line) => (
            <p key={`${line.slug}-${line.size}`} className="flex justify-between text-sm">
              <span>
                {line.name} · {line.color} · {line.size} × {line.qty}
              </span>
              <span className="tabular-nums">{formatCents(line.lineTotalCents)}</span>
            </p>
          ))}
          <p className="mt-4 flex justify-between tabular-nums"><span>Delivery</span><span>{formatCents(summary.shippingCents)}</span></p>
          <p className="mt-2 flex justify-between text-lg tabular-nums"><span>Total</span><span>{formatCents(summary.totalCents)}</span></p>
          <p className="mt-1 text-xs text-ink/50">Tax included</p>
          {summary.creditSpentCents > 0 ? <p className="mt-2 flex justify-between text-sm tabular-nums"><span>Credit</span><span>−{formatCents(summary.creditSpentCents)}</span></p> : null}
          <button type="button" onClick={pay} disabled={!ready} className="mt-5 w-full rounded-full bg-ink py-3 text-sm font-medium text-white disabled:opacity-40">
            Pay {formatCents(summary.totalCents)}
          </button>
          {process.env.NEXT_PUBLIC_STITCH_TEST_MODE === "true" ? (
            <p className="mt-3 text-xs text-ink/50">Test mode</p>
          ) : null}
        </aside>
      </main>
      {pendingFounder ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4">
          <div className="max-w-md rounded-3xl bg-bone p-6 text-ink">
            <h2 className="font-serif text-3xl tracking-tight">Founder delivery</h2>
            <p className="mt-3 text-sm leading-6 text-ink/80">
              R2,500. A founder brings the order in South Africa within 30 days and sits down for a coffee. If the visit cannot be kept, the founder fee is refunded and the order ships by the courier you choose.
            </p>
            <div className="mt-5 flex gap-3">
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
