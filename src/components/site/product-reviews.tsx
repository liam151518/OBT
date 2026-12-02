"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { formatRelativeTime } from "@/lib/format";

export type InternalReview = {
  _id: string;
  productSlug?: string;
  productName?: string;
  rating: number;
  title: string;
  body: string;
  authorName: string;
  createdAt: number;
};

export function SquareStars({
  rating,
  size = "md",
  muted = false,
}: {
  rating: number;
  size?: "sm" | "md" | "lg";
  muted?: boolean;
}) {
  const boxCls =
    size === "lg"
      ? "h-7 w-7 rounded-[5px]"
      : size === "sm"
        ? "h-4 w-4 rounded-[3px]"
        : "h-5 w-5 rounded-[4px]";
  const iconCls =
    size === "lg" ? "h-4 w-4" : size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3";

  return (
    <span className="inline-flex items-center gap-1" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = !muted && rating >= n - 0.25;
        const half = !muted && !filled && rating >= n - 0.75;
        return (
          <span
            key={n}
            className={`relative grid place-items-center overflow-hidden ${boxCls} ${
              filled
                ? "bg-ink text-white"
                : half
                  ? "bg-black/15 text-white"
                  : "bg-black/[0.08] text-ink/30"
            }`}
          >
            {half ? <span className="absolute inset-y-0 left-0 w-1/2 bg-ink" /> : null}
            <svg viewBox="0 0 16 16" className={`relative z-10 ${iconCls}`} fill="currentColor" aria-hidden>
              <path d="m8 1.6 1.85 3.75 4.15.6-3 2.92.71 4.13L8 11.05 4.29 13l.71-4.13-3-2.92 4.15-.6L8 1.6Z" />
            </svg>
          </span>
        );
      })}
    </span>
  );
}

function ratingWord(avg: number) {
  if (avg >= 4.5) return "Excellent";
  if (avg >= 4.0) return "Great";
  if (avg >= 3.5) return "Good";
  return "Verified";
}

export function ProductReviews({
  productName,
  productReviews,
  allReviews,
}: {
  productName: string;
  productReviews: InternalReview[];
  allReviews: InternalReview[];
}) {
  const [scope, setScope] = useState<"product" | "all">(
    productReviews.length > 0 || allReviews.length === 0 ? "product" : "all",
  );
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const scrollerRef = useRef<HTMLDivElement>(null);

  const activePool = scope === "product" ? productReviews : allReviews;

  const stats = useMemo(() => {
    const count = activePool.length;
    if (count === 0) {
      return {
        count: 0,
        avg: 0,
        dist: [5, 4, 3, 2, 1].map((star) => ({ star, count: 0, pct: 0 })),
      };
    }
    const sum = activePool.reduce((acc, r) => acc + r.rating, 0);
    const avg = sum / count;
    const dist = [5, 4, 3, 2, 1].map((star) => {
      const c = activePool.filter((r) => Math.round(r.rating) === star).length;
      return { star, count: c, pct: Math.round((c / count) * 100) };
    });
    return { count, avg, dist };
  }, [activePool]);

  const filtered = useMemo(() => {
    if (starFilter === null) return activePool;
    return activePool.filter((r) => Math.round(r.rating) === starFilter);
  }, [activePool, starFilter]);

  const scrollCards = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 360, behavior: "smooth" });
  };

  return (
    <section
      id="reviews"
      className="scroll-mt-24 border-y border-black/[0.08] bg-[#F8F7F4] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-[1380px] px-4 sm:px-8">
        {/* Top Centered Rating Summary Header (Day-1 / Trustbox layout) */}
        <div className="flex flex-col items-center text-center">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-2xl font-semibold tracking-tight text-ink sm:text-[26px]">
              {stats.count > 0 ? ratingWord(stats.avg) : "Verified Reviews"}
            </span>
            <SquareStars rating={stats.avg} size="lg" muted={stats.count === 0} />
          </div>

          <p className="mt-2.5 text-sm text-ink/70">
            {stats.count > 0 ? (
              <>
                Rated <strong className="tabular font-semibold text-ink">{stats.avg.toFixed(1)}</strong> / 5 based on{" "}
                <strong className="tabular font-semibold text-ink">
                  {stats.count} {stats.count === 1 ? "review" : "reviews"}
                </strong>{" "}
                · Verified One Body Temple orders
              </>
            ) : (
              <>Every review on One Body Temple comes from a confirmed customer order.</>
            )}
          </p>

          {allReviews.length > productReviews.length ? (
            <div className="mt-4 inline-flex rounded-xl border border-black/10 bg-white p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  setScope("product");
                  setStarFilter(null);
                }}
                className={`rounded-lg px-3 py-1.5 transition ${
                  scope === "product" ? "bg-ink text-white" : "text-ink/65 hover:text-ink"
                }`}
              >
                {productName} ({productReviews.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setScope("all");
                  setStarFilter(null);
                }}
                className={`rounded-lg px-3 py-1.5 transition ${
                  scope === "all" ? "bg-ink text-white" : "text-ink/65 hover:text-ink"
                }`}
              >
                All OBT pieces ({allReviews.length})
              </button>
            </div>
          ) : null}
        </div>

        {/* Sub-bar: Star filters + Write a review CTA + Carousel controls */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.08] pb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {stats.count > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => setStarFilter(null)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    starFilter === null
                      ? "bg-ink text-white"
                      : "bg-white text-ink/70 ring-1 ring-black/10 hover:text-ink"
                  }`}
                >
                  Showing {starFilter ? `${starFilter}-star` : "all"} reviews ({filtered.length})
                </button>
                {stats.dist
                  .filter((d) => d.count > 0)
                  .map((d) => (
                    <button
                      key={d.star}
                      type="button"
                      onClick={() => setStarFilter(starFilter === d.star ? null : d.star)}
                      className={`tabular rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                        starFilter === d.star
                          ? "bg-ink text-white"
                          : "bg-white text-ink/70 ring-1 ring-black/10 hover:text-ink"
                      }`}
                    >
                      {d.star} ★ ({d.count})
                    </button>
                  ))}
              </>
            ) : (
              <span className="text-xs font-medium text-ink/60">
                {productName} · Verified buyer ratings
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {filtered.length > 3 ? (
              <div className="hidden items-center gap-1.5 sm:flex">
                <button
                  type="button"
                  onClick={() => scrollCards(-1)}
                  aria-label="Previous reviews"
                  className="grid h-9 w-9 place-items-center rounded-full border border-black/12 bg-white text-ink transition hover:border-ink"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => scrollCards(1)}
                  aria-label="Next reviews"
                  className="grid h-9 w-9 place-items-center rounded-full border border-black/12 bg-white text-ink transition hover:border-ink"
                >
                  ›
                </button>
              </div>
            ) : null}

            <Link
              href="/account?section=reviews"
              className="inline-flex h-9 items-center rounded-xl bg-ink px-4 text-xs font-semibold text-white shadow-[0_2px_8px_rgba(14,14,14,0.12)] transition hover:bg-black active:translate-y-px"
            >
              Leave a review
            </Link>
          </div>
        </div>

        {/* Review Cards Grid / Carousel OR Honest Zero-Review Split Layout */}
        {filtered.length > 0 ? (
          <div
            ref={scrollerRef}
            className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          >
            {filtered.map((rev) => {
              const isLong = rev.body.length > 150;
              const isExpanded = Boolean(expandedIds[rev._id]);
              const shownBody =
                isLong && !isExpanded ? `${rev.body.slice(0, 150).trimEnd()}…` : rev.body;

              return (
                <article
                  key={rev._id}
                  className="flex flex-col justify-between rounded-2xl border border-black/[0.08] bg-white p-6 shadow-[0_2px_10px_rgba(14,14,14,0.03)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <SquareStars rating={rev.rating} size="sm" />
                        <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-ink/65">
                          <svg
                            viewBox="0 0 16 16"
                            className="h-3.5 w-3.5 text-ink"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            aria-hidden
                          >
                            <circle cx="8" cy="8" r="6.25" />
                            <path d="m5.4 8.1 1.7 1.7 3.5-3.6" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                          <span>Verified</span>
                        </span>
                      </div>
                      <span className="tabular text-xs text-ink/45">
                        {formatRelativeTime(rev.createdAt)}
                      </span>
                    </div>

                    <h3 className="mt-3.5 text-[15px] font-semibold leading-snug text-ink">
                      {rev.title}
                    </h3>

                    {rev.body && rev.body !== "Rated this piece." ? (
                      <p className="mt-1.5 text-sm leading-6 text-ink/75">{shownBody}</p>
                    ) : null}

                    {isLong ? (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedIds((prev) => ({ ...prev, [rev._id]: !isExpanded }))
                        }
                        className="mt-2 text-xs font-semibold text-ink underline underline-offset-4"
                      >
                        {isExpanded ? "Show less" : "Read more"}
                      </button>
                    ) : null}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-black/[0.06] pt-3 text-xs text-ink/55">
                    <span className="font-medium text-ink/75">{rev.authorName}</span>
                    {rev.productName ? <span>{rev.productName}</span> : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 grid items-center gap-6 rounded-2xl border border-black/[0.08] bg-white p-6 sm:p-8 lg:grid-cols-[280px_1fr]">
            <div className="space-y-2 border-b border-black/[0.08] pb-5 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-8">
              {[5, 4, 3, 2, 1].map((star) => (
                <div key={star} className="flex items-center gap-2.5 text-xs">
                  <span className="tabular w-10 font-medium text-ink/70">{star} star</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/[0.06]" />
                  <span className="tabular w-6 text-right text-ink/45">0</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-serif text-2xl tracking-tight text-ink">
                  First reviews on {productName}
                </h3>
                <p className="mt-1 max-w-md text-sm leading-6 text-ink/65">
                  Trained in this piece already? Open your account to rate it with stars in one tap.
                </p>
              </div>
              <Link
                href="/account?section=reviews"
                className="inline-flex h-11 shrink-0 items-center rounded-xl bg-ink px-5 text-sm font-semibold text-white transition hover:bg-black"
              >
                Rate your piece
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
