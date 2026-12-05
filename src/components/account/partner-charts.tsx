"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Charts for the partner page. Unlike the desk charts, these measure their
 * container and draw at that size, so they fill the card edge to edge at any
 * width instead of sitting as a fixed-size island inside it.
 */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => setWidth(node.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return { ref, width };
}

const INK = "#0E0E0E";
const EMBER = "#C2410C";
const GRID = "#E4E4E0";

function niceMax(value: number) {
  if (value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const normalised = value / magnitude;
  const step = normalised <= 1 ? 1 : normalised <= 2 ? 2 : normalised <= 5 ? 5 : 10;
  return step * magnitude;
}

/** Full-bleed revenue area chart. Fills the card at any width. */
export function RevenueArea({
  points,
  height = 220,
  label = "Attributed revenue",
}: {
  points: { day: string; cents: number }[];
  height?: number;
  label?: string;
}) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const w = Math.max(width, 240);
  const pad = { top: 12, right: 4, bottom: 22, left: 44 };
  const innerW = w - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const values = points.map((p) => p.cents);
  const max = niceMax(Math.max(...values, 0));
  const allZero = values.every((v) => v === 0);
  const count = Math.max(points.length - 1, 1);

  const x = (i: number) => pad.left + (i / count) * innerW;
  const y = (v: number) => pad.top + innerH - (max === 0 ? 0 : (v / max) * innerH);

  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.cents).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)},${pad.top + innerH} L${x(0).toFixed(1)},${pad.top + innerH} Z`;

  const ticks = [0, 0.5, 1].map((t) => Math.round(max * t));
  const first = points[0]?.day;
  const last = points[points.length - 1]?.day;

  return (
    <div ref={ref} className="h-full w-full">
      {width > 0 ? (
        <svg
          width={w}
          height={height}
          viewBox={`0 0 ${w} ${height}`}
          role="img"
          aria-label={label}
          className="block"
        >
          <defs>
            <linearGradient id="partner-revenue-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={EMBER} stopOpacity="0.22" />
              <stop offset="100%" stopColor={EMBER} stopOpacity="0" />
            </linearGradient>
          </defs>

          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={w - pad.right}
                y1={y(tick)}
                y2={y(tick)}
                stroke={GRID}
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={y(tick) + 3.5}
                textAnchor="end"
                className="tabular fill-[#6E6E6E] text-[10px]"
              >
                R{Math.round(tick / 100)}
              </text>
            </g>
          ))}

          {!allZero ? <path d={area} fill="url(#partner-revenue-fill)" /> : null}
          {!allZero ? (
            <path d={line} fill="none" stroke={EMBER} strokeWidth="2" strokeLinejoin="round" />
          ) : (
            <line
              x1={pad.left}
              x2={w - pad.right}
              y1={pad.top + innerH}
              y2={pad.top + innerH}
              stroke={INK}
              strokeOpacity="0.25"
              strokeWidth="2"
            />
          )}

          {first ? (
            <text x={pad.left} y={height - 6} className="fill-[#9E9E98] text-[10px]">
              {first.slice(5)}
            </text>
          ) : null}
          {last && last !== first ? (
            <text x={w - pad.right} y={height - 6} textAnchor="end" className="fill-[#9E9E98] text-[10px]">
              {last.slice(5)}
            </text>
          ) : null}
        </svg>
      ) : null}
    </div>
  );
}

/** Full-bleed funnel as horizontal bars. No nested box. */
export function StageBars({
  steps,
}: {
  steps: { key: string; label: string; ordered: number; raw: number }[];
}) {
  const max = Math.max(steps[0]?.ordered ?? 0, 1);
  return (
    <div className="flex h-full flex-col justify-between gap-2">
      {steps.map((step, index) => {
        const pct = max > 0 ? Math.round((step.ordered / max) * 100) : 0;
        const previous = steps[index - 1]?.ordered ?? step.ordered;
        const drop =
          index > 0 && previous > 0 ? Math.round(((previous - step.ordered) / previous) * 100) : null;
        return (
          <div key={step.key} className="min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <span className="truncate text-xs font-medium text-ink/75">{step.label}</span>
              <span className="tabular shrink-0 text-xs font-semibold text-ink">
                {step.ordered}
                {drop !== null && drop > 0 ? (
                  <span className="ml-1.5 font-normal text-ink/40">-{drop}%</span>
                ) : null}
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F4F4F1]">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.max(pct, step.ordered > 0 ? 4 : 0)}%`,
                  background: index === 0 ? INK : EMBER,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Full-bleed payout progress. Replaces the bordered gauge. */
export function PayoutProgress({
  availableCents,
  goalCents,
}: {
  availableCents: number;
  goalCents: number;
}) {
  const pct = Math.min(100, Math.round((availableCents / goalCents) * 100));
  const reached = availableCents >= goalCents;
  const remaining = Math.max(0, goalCents - availableCents);
  const rand = (cents: number) => `R${Math.round(cents / 100).toLocaleString("en-ZA")}`;

  return (
    <div className="flex h-full flex-col justify-between gap-4">
      <div>
        <p className="tabular font-serif text-3xl leading-none tracking-tight text-ink">
          {rand(availableCents)}
        </p>
        <p className="mt-1.5 text-xs text-ink/60">
          {reached ? "Ready to request" : `${rand(remaining)} to reach the ${rand(goalCents)} minimum`}
        </p>
      </div>
      <div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F4F4F1]">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, background: reached ? "#15803D" : EMBER }}
          />
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-ink/45">
          <span className="tabular">R0</span>
          <span className="tabular">{rand(goalCents)}</span>
        </div>
      </div>
    </div>
  );
}

/** Full-bleed order mix as a single stacked bar with a legend. */
export function OrderMix({ paid, waiting }: { paid: number; waiting: number }) {
  const total = paid + waiting;
  const paidPct = total > 0 ? Math.round((paid / total) * 100) : 0;

  return (
    <div className="flex h-full flex-col justify-between gap-4">
      <div>
        <p className="tabular font-serif text-3xl leading-none tracking-tight text-ink">{total}</p>
        <p className="mt-1.5 text-xs text-ink/60">
          {total === 0 ? "No orders yet" : `${paidPct}% paid`}
        </p>
      </div>
      {total > 0 ? (
        <>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#F4F4F1]">
            <div
              className="h-full transition-all duration-500"
              style={{ width: `${paidPct}%`, background: "#0F766E" }}
            />
            <div
              className="h-full transition-all duration-500"
              style={{ width: `${100 - paidPct}%`, background: "#B45309" }}
            />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-ink/70">
              <span className="h-2 w-2 rounded-full bg-[#0F766E]" />
              Paid <strong className="tabular font-semibold text-ink">{paid}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-ink/70">
              <span className="h-2 w-2 rounded-full bg-[#B45309]" />
              Awaiting <strong className="tabular font-semibold text-ink">{waiting}</strong>
            </span>
          </div>
        </>
      ) : (
        <p className="text-[11px] text-ink/45">Share your link to get the first order.</p>
      )}
    </div>
  );
}
