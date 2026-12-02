"use client";

import Link from "next/link";
import { useState } from "react";
import type { AccountReviewPick } from "@/components/account/types";
import type { Product } from "@/data/products";
import { formatMajor, formatShortDate } from "@/lib/format";

const RATING_WORDS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Solid",
  4: "Great",
  5: "Excellent",
};

function SquareStarPicker({
  rating,
  onPick,
}: {
  rating: number;
  onPick?: (next: number) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= rating;
        return (
          <button
            key={star}
            type="button"
            disabled={!onPick}
            onClick={() => onPick?.(star)}
            aria-label={`Rate ${star} out of 5 stars`}
            className={`grid h-9 w-9 place-items-center rounded-lg transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-default ${
              filled
                ? "bg-ink text-white shadow-xs"
                : "bg-bone text-ink/30 ring-1 ring-black/10 hover:text-ink/60"
            }`}
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4 fill-current">
              <path d="m10 2.2 2.3 4.7 5.2.8-3.8 3.6.9 5.2L10 14l-4.6 2.5.9-5.2L2.5 7.7l5.2-.8L10 2.2Z" />
            </svg>
          </button>
        );
      })}
      <span className="ml-1.5 text-xs font-semibold text-ink">{RATING_WORDS[rating] ?? "Great"}</span>
    </div>
  );
}

function PieceRatingCard({
  pick,
  onSubmit,
}: {
  pick: AccountReviewPick;
  onSubmit?: (formData: FormData) => Promise<void>;
}) {
  const [editing, setEditing] = useState(!pick.existing);
  const [rating, setRating] = useState(pick.existing?.rating ?? 5);
  const [note, setNote] = useState(
    pick.existing?.body && pick.existing.body !== "Rated this piece."
      ? pick.existing.body
      : "",
  );
  const [busy, setBusy] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  if (pick.existing && !editing) {
    return (
      <article className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-black/[0.09] bg-white p-5 shadow-[0_1px_2px_rgba(14,14,14,0.03)]">
        <div className="flex min-w-0 items-start gap-4">
          {pick.image ? (
            <img
              src={pick.image}
              alt=""
              className="h-20 w-16 shrink-0 rounded-xl border border-black/10 bg-white object-contain p-1"
            />
          ) : null}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/product/${pick.slug}`}
                className="text-sm font-semibold text-ink hover:underline"
              >
                {pick.name}
              </Link>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                  pick.existing.status === "published"
                    ? "bg-ink text-white"
                    : "bg-bone text-ink"
                }`}
              >
                {pick.existing.status === "published" ? "Published" : "Submitted"}
              </span>
            </div>
            <p className="tabular mt-0.5 text-xs text-ink/60">
              {pick.color} · Size {pick.size}
              {pick.reference ? ` · ${pick.reference}` : ""}
            </p>
            <div className="mt-2.5">
              <SquareStarPicker rating={pick.existing.rating} />
            </div>
            {pick.existing.body && pick.existing.body !== "Rated this piece." ? (
              <p className="mt-2.5 text-sm leading-6 text-ink/80">{pick.existing.body}</p>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditing(true)}
          className="h-8 rounded-xl border border-black/12 bg-[#F8F7F4] px-3 text-xs font-semibold text-ink transition hover:bg-bone"
        >
          Update
        </button>
      </article>
    );
  }

  return (
    <form
      action={async (formData) => {
        setBusy(true);
        setError("");
        setSavedMsg("");
        try {
          if (onSubmit) {
            await onSubmit(formData);
          }
          setSavedMsg("Saved");
          if (pick.existing) setEditing(false);
        } catch (caught) {
          setError(caught instanceof Error ? caught.message : "Could not save review");
        } finally {
          setBusy(false);
        }
      }}
      className="rounded-2xl border border-black/[0.11] bg-white p-5 shadow-[0_2px_6px_-2px_rgba(14,14,14,0.05)]"
    >
      <input type="hidden" name="orderId" value={pick.orderId} />
      <input type="hidden" name="slug" value={pick.slug} />
      <input type="hidden" name="title" value={pick.name} />
      <input type="hidden" name="rating" value={rating} />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {pick.image ? (
            <img
              src={pick.image}
              alt=""
              className="h-20 w-16 shrink-0 rounded-xl border border-black/10 bg-white object-contain p-1"
            />
          ) : null}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">{pick.name}</p>
            <p className="tabular mt-0.5 text-xs text-ink/60">
              {pick.color} · Size {pick.size}
              {pick.reference ? ` · ${pick.reference}` : ""} · Ordered{" "}
              {formatShortDate(pick.orderedAt)}
            </p>
            <div className="mt-2.5">
              <SquareStarPicker rating={rating} onPick={setRating} />
            </div>
          </div>
        </div>
      </div>

      <textarea
        name="body"
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional note on fit, drape, or training wear. Stars alone are enough."
        className="mt-3.5 w-full rounded-xl border border-black/15 bg-[#F8F7F4] p-3 text-sm text-ink outline-none transition focus:border-ink focus:bg-white focus:ring-2 focus:ring-ink/12"
      />

      {error ? <p className="mt-2 text-xs font-medium text-ink">{error}</p> : null}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-ink/55">Verified against {pick.reference ?? "your order"}</span>
        <div className="flex items-center gap-2">
          {savedMsg ? <span className="text-xs font-semibold text-ink">{savedMsg}</span> : null}
          {pick.existing ? (
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="h-9 rounded-xl px-3 text-xs font-medium text-ink/65 hover:text-ink"
            >
              Cancel
            </button>
          ) : null}
          <button
            type="submit"
            disabled={busy}
            className="h-9 rounded-xl bg-ink px-4 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-black active:translate-y-px disabled:opacity-45"
          >
            {busy ? "Saving…" : pick.existing ? "Save update" : "Submit rating"}
          </button>
        </div>
      </div>
    </form>
  );
}

export function ReviewsRoom({
  picks,
  catalog,
  onSubmitReview,
}: {
  picks: AccountReviewPick[];
  catalog: Product[];
  onSubmitReview?: (formData: FormData) => Promise<void>;
}) {
  const unreviewed = picks.filter((p) => !p.existing);
  const reviewed = picks.filter((p) => Boolean(p.existing));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">
          Verified Reviews
        </h1>
        <p className="mt-1 text-sm text-ink/65">
          Every rating on One Body Temple comes from a paid order. Tap a star rating in seconds, or
          add a note on sizing.
        </p>
      </div>

      {/* SUMMARY STRIP */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-black/[0.09] bg-white p-4">
          <span className="text-xs text-ink/60">Eligible pieces</span>
          <p className="tabular mt-1 font-serif text-2xl text-ink">{picks.length}</p>
        </div>
        <div className="rounded-2xl border border-black/[0.09] bg-white p-4">
          <span className="text-xs text-ink/60">Ready to rate</span>
          <p className="tabular mt-1 font-serif text-2xl text-ink">{unreviewed.length}</p>
        </div>
        <div className="rounded-2xl border border-black/[0.09] bg-white p-4">
          <span className="text-xs text-ink/60">Submitted</span>
          <p className="tabular mt-1 font-serif text-2xl text-ink">{reviewed.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {picks.length === 0 ? (
            <div className="rounded-2xl border border-black/[0.09] bg-white p-6 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
              <h2 className="font-serif text-xl tracking-tight text-ink">
                No paid pieces to rate yet
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-ink/70">
                We never fabricate storefront reviews. As soon as your first piece is marked paid,
                it unlocks here for 1-tap star rating.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {catalog.map((product) => (
                  <Link
                    key={product.slug}
                    href={`/product/${product.slug}`}
                    className="group rounded-xl border border-black/[0.08] bg-[#F8F7F4] p-3 transition hover:border-black/25 hover:bg-white"
                  >
                    <div className="aspect-[4/5] overflow-hidden rounded-lg bg-white p-2">
                      <img
                        src={product.representative.src}
                        alt={product.name}
                        className="h-full w-full object-contain transition group-hover:scale-[1.03]"
                      />
                    </div>
                    <p className="mt-2.5 text-xs font-semibold text-ink">{product.name}</p>
                    <p className="tabular text-xs text-ink/60">{formatMajor(product.price)}</p>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <>
              {unreviewed.map((pick) => (
                <PieceRatingCard key={pick.key} pick={pick} onSubmit={onSubmitReview} />
              ))}
              {reviewed.length > 0 ? (
                <div className="space-y-3 pt-2">
                  {unreviewed.length > 0 ? (
                    <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">
                      Your submitted ratings
                    </h2>
                  ) : null}
                  {reviewed.map((pick) => (
                    <PieceRatingCard key={pick.key} pick={pick} onSubmit={onSubmitReview} />
                  ))}
                </div>
              ) : null}
            </>
          )}
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <section className="rounded-2xl border border-black/[0.09] bg-white p-5 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
            <h2 className="font-serif text-lg tracking-tight text-ink">Verified Standard</h2>
            <ul className="mt-3 space-y-2.5 text-xs leading-5 text-ink/70">
              <li className="rounded-xl bg-[#F8F7F4] p-3">
                <strong className="block font-semibold text-ink">Order-backed only</strong>
                Every review links to a real One Body Temple order reference.
              </li>
              <li className="rounded-xl bg-[#F8F7F4] p-3">
                <strong className="block font-semibold text-ink">One tap is enough</strong>
                Select 1 to 5 stars and submit. Add fit or fabric notes only if you want to.
              </li>
              <li className="rounded-xl bg-[#F8F7F4] p-3">
                <strong className="block font-semibold text-ink">Editable anytime</strong>
                Once you have trained in a piece for a few months, come back and update your note.
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
