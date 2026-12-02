"use client";

import Link from "next/link";
import { useState } from "react";
import type { AccountReviewPick } from "@/components/account/types";
import { formatShortDate } from "@/lib/format";

function sectionHref(baseHref: string, extraQuery: string, section: string, params?: Record<string, string>) {
  const qs = new URLSearchParams(extraQuery || "");
  qs.set("section", section);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v) qs.set(k, v);
    }
  }
  return `${baseHref}?${qs.toString()}`;
}

export function ExchangeRoom({
  picks,
  name,
  email,
  onJoinWaitlist,
  baseHref = "/account",
  extraQuery = "",
}: {
  picks: AccountReviewPick[];
  name: string;
  email: string;
  onJoinWaitlist?: (formData: FormData) => Promise<void>;
  baseHref?: string;
  extraQuery?: string;
}) {
  const [intent, setIntent] = useState<"sell" | "swap" | "buy">("swap");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [joined, setJoined] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">
              OBT Exchange
            </h1>
            <span className="rounded-full bg-bone px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-ink ring-1 ring-black/10">
              In Development
            </span>
          </div>
          <p className="mt-1 text-sm text-ink/65">
            Resell or swap verified One Body Temple pieces directly from your order history when a
            size or cut changes.
          </p>
        </div>

        <Link
          href={sectionHref(baseHref, extraQuery, "support", {
            topic: "Size exchange request on recent order",
          })}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white px-4 text-xs font-semibold text-ink ring-1 ring-black/15 shadow-2xs transition hover:bg-bone/70"
        >
          <span>Need an immediate size swap? Message Support →</span>
        </Link>
      </div>

      {/* HERO ARCHITECTURE BANNER */}
      <section
        className="relative overflow-hidden rounded-3xl p-6 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_20px_38px_-16px_rgba(14,14,14,0.42)] sm:p-8"
        style={{
          background:
            "linear-gradient(142deg, #090909 0%, #1B1917 48%, #3B352F 86%, #746C61 136%)",
        }}
      >
        <div className="max-w-2xl">
          <span className="rounded-full bg-white/14 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white ring-1 ring-white/20">
            Verified Circular Locker
          </span>
          <h2 className="mt-3 font-serif text-2xl leading-snug tracking-tight text-white sm:text-3xl">
            Every piece you buy carries proof of origin. Soon you can pass it on inside OBT.
          </h2>
          <p className="mt-2 text-xs leading-6 text-white/75 sm:text-sm">
            If your training weight shifts or a size is not quite right after the return window,
            OBT Exchange will let you list authentic pieces straight from your account locker for
            store credit or bank payout, with zero unverified listings.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 border-t border-white/14 pt-5 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/[0.07] p-3.5">
            <span className="tabular text-[11px] font-semibold text-white/60">Step 1</span>
            <p className="mt-1 text-xs font-semibold text-white">Pick from your locker</p>
            <p className="mt-0.5 text-[11px] leading-5 text-white/65">
              Original colourway, size, and order reference attach automatically.
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.07] p-3.5">
            <span className="tabular text-[11px] font-semibold text-white/60">Step 2</span>
            <p className="mt-1 text-xs font-semibold text-white">Set condition &amp; price</p>
            <p className="mt-0.5 text-[11px] leading-5 text-white/65">
              Unworn wrong-size swap or cared-for rotation piece.
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.07] p-3.5">
            <span className="tabular text-[11px] font-semibold text-white/60">Step 3</span>
            <p className="mt-1 text-xs font-semibold text-white">Settle in credit or ZAR</p>
            <p className="mt-0.5 text-[11px] leading-5 text-white/65">
              Choose instant OBT Store Credit toward your new size or EFT payout.
            </p>
          </div>
        </div>
      </section>

      {/* 12-COL LOCKER PREVIEW + EARLY ACCESS */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-black/[0.09] bg-white p-6 shadow-[0_1px_2px_rgba(14,14,14,0.04)] lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl tracking-tight text-ink">
                Exchange-Eligible Locker
              </h2>
              <p className="text-xs text-ink/60">
                Pieces on your account with verified order lineage.
              </p>
            </div>
            <span className="tabular rounded-lg bg-bone px-2.5 py-1 text-xs font-semibold text-ink">
              {picks.length} {picks.length === 1 ? "piece" : "pieces"}
            </span>
          </div>

          {picks.length === 0 ? (
            <div className="mt-4 rounded-xl bg-[#F8F7F4] p-5">
              <p className="text-xs font-semibold text-ink">No locker pieces recorded yet</p>
              <p className="mt-1 text-xs leading-5 text-ink/65">
                Every paid piece you purchase on One Body Temple is automatically registered to
                your locker here, ready for 1-click verification when Exchange opens.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-black/[0.07]">
              {picks.map((piece) => (
                <li
                  key={piece.key}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    {piece.image ? (
                      <img
                        src={piece.image}
                        alt=""
                        className="h-14 w-12 shrink-0 rounded-xl border border-black/10 bg-white object-contain p-1"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{piece.name}</p>
                      <p className="tabular text-xs text-ink/60">
                        {piece.color} · Size {piece.size} · {piece.reference ?? "Verified"} ·{" "}
                        {formatShortDate(piece.orderedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-bone px-2.5 py-1 text-[11px] font-semibold text-ink">
                      Lineage verified
                    </span>
                    <Link
                      href={sectionHref(baseHref, extraQuery, "support", {
                        orderId: piece.orderId,
                        topic: `Size swap inquiry: ${piece.name} (${piece.size})`,
                      })}
                      className="inline-flex h-8 items-center rounded-xl border border-black/12 bg-white px-3 text-xs font-semibold text-ink transition hover:bg-bone/70"
                    >
                      Size help
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="lg:col-span-5">
          <form
            action={async (formData) => {
              setBusy(true);
              try {
                if (onJoinWaitlist) {
                  await onJoinWaitlist(formData);
                }
                setJoined(true);
              } finally {
                setBusy(false);
              }
            }}
            className="space-y-4 rounded-2xl border border-black/[0.09] bg-white p-6 shadow-[0_1px_2px_rgba(14,14,14,0.04)]"
          >
            <div>
              <h2 className="font-serif text-xl tracking-tight text-ink">Early Access Priority</h2>
              <p className="mt-1 text-xs leading-5 text-ink/65">
                Tell us how you plan to use OBT Exchange and we will notify your account first when
                member listings open.
              </p>
            </div>

            <input type="hidden" name="name" value={name || "OBT Member"} />
            <input type="hidden" name="email" value={email} />
            <input type="hidden" name="intent" value={intent} />

            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Exchange interest">
              {(
                [
                  { id: "swap", label: "Swap a size" },
                  { id: "sell", label: "Resell piece" },
                  { id: "buy", label: "Shop resale" },
                ] as const
              ).map((opt) => {
                const active = intent === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setIntent(opt.id)}
                    className={`h-9 rounded-xl text-xs font-semibold transition ${
                      active
                        ? "bg-ink text-white shadow-xs"
                        : "bg-[#F8F7F4] text-ink/75 ring-1 ring-black/[0.08] hover:bg-bone/60"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <label className="block text-xs font-semibold text-ink">
              Optional note (piece or size you want to swap)
              <textarea
                name="note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="For example: Washed Cotton Black M for L…"
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-[#F8F7F4] p-3 text-sm font-normal text-ink outline-none transition focus:border-ink focus:bg-white"
              />
            </label>

            {joined ? (
              <div className="rounded-xl bg-bone px-4 py-3 text-xs font-semibold text-ink">
                You are on the OBT Exchange priority list. We will message your account when member
                listings go live.
              </div>
            ) : (
              <button
                type="submit"
                disabled={busy || !email}
                className="h-11 w-full rounded-xl bg-ink px-5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-black active:translate-y-px disabled:opacity-45"
              >
                {busy ? "Registering…" : "Notify me when Exchange opens"}
              </button>
            )}
          </form>
        </aside>
      </div>
    </div>
  );
}
