"use client";

import { useId, useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { area as d3Area, arc as d3Arc, curveMonotoneX, line as d3Line, pie as d3Pie } from "d3-shape";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import worldAtlas from "world-atlas/countries-110m.json";
import { NUMERIC_TO_ISO2 } from "./country-codes";
import { formatAxisCents, formatCents, formatDay } from "@/lib/format";
import { trendLine, type FunnelStep } from "@/lib/desk-metrics";

// ---------------------------------------------------------------------------
// 1. Sparkline (50px interactive scrub sparkline for PerformanceStrip)
// ---------------------------------------------------------------------------

export function Sparkline({
  values,
  color = "var(--chart-1)",
  hoveredIndex,
  onHoverIndex,
}: {
  values: number[];
  color?: string;
  hoveredIndex?: number | null;
  onHoverIndex?: (index: number | null) => void;
}) {
  const gradId = useId();
  const width = 180;
  const height = 50;
  const padY = 6;
  const safe = values.length > 0 ? values : [0, 0];
  const allZero = safe.every((v) => v === 0);
  const maxVal = Math.max(...safe, 1);

  const x = scaleLinear()
    .domain([0, Math.max(safe.length - 1, 1)])
    .range([2, width - 2]);
  const y = scaleLinear()
    .domain([0, maxVal])
    .range([height - padY, padY]);

  const points = safe.map((v, i) => [x(i), allZero ? height - padY : y(v)] as [number, number]);

  const linePath =
    d3Line<[number, number]>()
      .x((d) => d[0])
      .y((d) => d[1])
      .curve(curveMonotoneX)(points) ?? `M 2 ${height - padY} L ${width - 2} ${height - padY}`;

  const areaPath =
    !allZero
      ? d3Area<[number, number]>()
          .x((d) => d[0])
          .y0(height - 2)
          .y1((d) => d[1])
          .curve(curveMonotoneX)(points) ?? ""
      : "";

  const activePoint =
    hoveredIndex !== null && hoveredIndex !== undefined && points[hoveredIndex]
      ? points[hoveredIndex]
      : null;

  return (
    <div
      className="bkm-sparkline-host"
      onMouseLeave={() => onHoverIndex?.(null)}
      onMouseMove={(event) => {
        if (!onHoverIndex || safe.length === 0) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const rel = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(rect.width, 1)));
        const idx = Math.round(rel * Math.max(safe.length - 1, 0));
        onHoverIndex(idx);
      }}
    >
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="h-[50px] w-full" aria-hidden>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.18" />
            <stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        {areaPath ? <path d={areaPath} fill={`url(#${gradId})`} /> : null}
        <path
          d={linePath}
          fill="none"
          stroke={allZero ? "#D4D4CE" : color}
          strokeWidth="1.85"
          vectorEffect="non-scaling-stroke"
        />
        {activePoint ? (
          <line
            x1={activePoint[0]}
            x2={activePoint[0]}
            y1={2}
            y2={height - 2}
            stroke="#161616"
            strokeOpacity="0.22"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
      </svg>
      {activePoint ? (
        <span
          className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white"
          style={{
            left: `${(activePoint[0] / width) * 100}%`,
            top: `${(activePoint[1] / height) * 100}%`,
            backgroundColor: color,
          }}
        />
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. RevenueBandChart (Current line + Prior shaded band + TrendLine + Order bars)
// ---------------------------------------------------------------------------

export type RevenueDayPoint = {
  day: string;
  cents: number;
  previousCents: number;
  orders: number;
};

export function RevenueBandChart({
  data,
  hasPrevious,
}: {
  data: RevenueDayPoint[];
  hasPrevious: boolean;
}) {
  const gradId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 680;
  const height = 224;
  const pad = { top: 14, right: 16, bottom: 26, left: 50 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const safe: RevenueDayPoint[] =
    data.length > 0
      ? data
      : [
          { day: "", cents: 0, previousCents: 0, orders: 0 },
          { day: "", cents: 0, previousCents: 0, orders: 0 },
        ];

  const currentVals = safe.map((d) => d.cents);
  const prevVals = safe.map((d) => d.previousCents);
  const trendVals = useMemo(() => trendLine(currentVals), [currentVals]);
  const maxRev = Math.max(...currentVals, ...(hasPrevious ? prevVals : [0]), ...trendVals, 0);
  const allZero = maxRev === 0;
  const domainMax = allZero ? 100_00 : maxRev * 1.12;

  const maxOrders = Math.max(...safe.map((d) => d.orders), 1);
  const ordersDomainMax = maxOrders * 2.6;

  const x = scaleLinear()
    .domain([0, Math.max(safe.length - 1, 1)])
    .range([pad.left, pad.left + innerW]);

  const yRev = scaleLinear()
    .domain([0, domainMax])
    .range([pad.top + innerH, pad.top]);

  const yOrd = scaleLinear()
    .domain([0, ordersDomainMax])
    .range([pad.top + innerH, pad.top]);

  const curPts = safe.map((d, i) => [x(i), allZero ? pad.top + innerH : yRev(d.cents)] as [number, number]);
  const prevPts = safe.map((d, i) => [x(i), allZero ? pad.top + innerH : yRev(d.previousCents)] as [number, number]);
  const trendPts = trendVals.map((v, i) => [x(i), allZero ? pad.top + innerH : yRev(v)] as [number, number]);

  const lineGen = d3Line<[number, number]>().x((d) => d[0]).y((d) => d[1]).curve(curveMonotoneX);
  const areaGen = d3Area<[number, number]>()
    .x((d) => d[0])
    .y0(pad.top + innerH)
    .y1((d) => d[1])
    .curve(curveMonotoneX);

  const curLine = lineGen(curPts) ?? "";
  const curArea = !allZero ? (areaGen(curPts) ?? "") : "";
  const prevArea = hasPrevious && prevVals.some((v) => v > 0) ? (areaGen(prevPts) ?? "") : "";
  const prevLine = hasPrevious && prevVals.some((v) => v > 0) ? (lineGen(prevPts) ?? "") : "";
  const trendPath = !allZero ? (d3Line<[number, number]>().x((d) => d[0]).y((d) => d[1])(trendPts) ?? "") : "";

  const yTicks = allZero ? [0] : [0, Math.round(domainMax / 2), Math.round(domainMax)];
  const xTickIndices = useMemo(() => {
    const last = safe.length - 1;
    if (last <= 0) return [0];
    if (last <= 7) return safe.map((_, i) => i);
    const step = Math.max(1, Math.floor(last / 5));
    const indices: number[] = [];
    for (let i = 0; i <= last; i += step) indices.push(i);
    if (indices[indices.length - 1] !== last) indices.push(last);
    return indices;
  }, [safe]);

  const barW = Math.max(3, Math.min(12, (innerW / Math.max(safe.length, 1)) * 0.52));
  const hovered = hoverIdx !== null ? safe[hoverIdx] : null;

  return (
    <div
      className="bkm-chart-host flex-1"
      onMouseLeave={() => setHoverIdx(null)}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const relX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * width;
        const clamped = Math.max(pad.left, Math.min(pad.left + innerW, relX));
        const idx = Math.round(((clamped - pad.left) / Math.max(innerW, 1)) * Math.max(safe.length - 1, 0));
        setHoverIdx(idx);
      }}
    >
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[224px] w-full" role="img" aria-label="Recognised revenue">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        <g className="bkm-cartesian-grid">
          {yTicks.map((tick) => (
            <g key={tick}>
              <line x1={pad.left} x2={pad.left + innerW} y1={yRev(tick)} y2={yRev(tick)} />
              <text x={pad.left - 8} y={yRev(tick) + 4} textAnchor="end" className="bkm-axis-label">
                {formatAxisCents(tick)}
              </text>
            </g>
          ))}
        </g>

        {/* Prior window shaded band */}
        {prevArea ? <path d={prevArea} fill="var(--chart-2)" fillOpacity="0.10" /> : null}
        {prevLine ? (
          <path
            d={prevLine}
            fill="none"
            stroke="var(--chart-2)"
            strokeOpacity="0.28"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />
        ) : null}

        {/* Daily order SeriesBars capped at max * 2.6 */}
        {safe.map((d, i) => {
          if (d.orders <= 0) return null;
          const bx = x(i) - barW / 2;
          const by = yOrd(d.orders);
          const bh = Math.max(2, pad.top + innerH - by);
          return (
            <rect
              key={`${d.day}-${i}`}
              x={bx}
              y={by}
              width={barW}
              height={bh}
              rx={2}
              fill="var(--chart-4)"
              fillOpacity={hoverIdx === i ? 0.55 : 0.24}
            />
          );
        })}

        {/* Current revenue area + solid line */}
        {curArea ? <path d={curArea} fill={`url(#${gradId})`} /> : null}
        {trendPath ? (
          <path
            d={trendPath}
            fill="none"
            stroke="var(--chart-3)"
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />
        ) : null}
        <path
          d={curLine}
          fill="none"
          stroke={allZero ? "#C8C8C2" : "var(--chart-1)"}
          strokeWidth="2.25"
        />

        {/* X-axis ticks */}
        {xTickIndices.map((idx) => (
          <text
            key={idx}
            x={x(idx)}
            y={height - 6}
            textAnchor={idx === 0 ? "start" : idx === safe.length - 1 ? "end" : "middle"}
            className="bkm-axis-label"
          >
            {formatDay(safe[idx]?.day ?? "")}
          </text>
        ))}

        {/* Hover crosshair */}
        {hoverIdx !== null && curPts[hoverIdx] ? (
          <g>
            <line
              x1={curPts[hoverIdx][0]}
              x2={curPts[hoverIdx][0]}
              y1={pad.top}
              y2={pad.top + innerH}
              stroke="#161616"
              strokeOpacity="0.2"
              strokeDasharray="2 2"
            />
            <circle
              cx={curPts[hoverIdx][0]}
              cy={curPts[hoverIdx][1]}
              r={4}
              fill="var(--chart-1)"
              stroke="#ffffff"
              strokeWidth={2}
            />
          </g>
        ) : null}
      </svg>

      {hovered && hoverIdx !== null ? (
        <div
          className="bkm-tooltip absolute top-2"
          style={{
            left: hoverIdx > safe.length * 0.65 ? undefined : `${Math.max(8, (hoverIdx / Math.max(safe.length - 1, 1)) * 70)}%`,
            right: hoverIdx > safe.length * 0.65 ? "12px" : undefined,
          }}
        >
          <p className="font-medium text-white/80">{formatDay(hovered.day)}</p>
          <p className="mt-0.5 font-semibold text-white">{formatCents(hovered.cents)}</p>
          {hasPrevious ? (
            <p className="text-white/70">Prior: {formatCents(hovered.previousCents)}</p>
          ) : null}
          <p className="text-white/70">{hovered.orders} {hovered.orders === 1 ? "order" : "orders"}</p>
        </div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. OrdersDonut (172px, innerRadius: 52, custom PieCenter reading 0 when empty)
// ---------------------------------------------------------------------------

export type DonutSlice = {
  key: string;
  label: string;
  value: number;
  color: string;
};

export function OrdersDonut({ slices }: { slices: DonutSlice[] }) {
  const [hovered, setHovered] = useState<DonutSlice | null>(null);
  const total = slices.reduce((sum, s) => sum + s.value, 0);

  const arcs = useMemo(() => {
    const nonZero = slices.filter((s) => s.value > 0);
    if (nonZero.length === 0) return [];
    const pieGen = d3Pie<DonutSlice>()
      .value((d) => d.value)
      .sort(null)
      .padAngle(nonZero.length > 1 ? 0.025 : 0);
    const arcGen = d3Arc<ReturnType<typeof pieGen>[number]>()
      .innerRadius(52)
      .outerRadius(78)
      .cornerRadius(3);
    return pieGen(nonZero).map((item) => ({
      slice: item.data,
      path: arcGen(item) ?? "",
    }));
  }, [slices]);

  return (
    <div className="bkm-pie-host mx-auto">
      <svg viewBox="-86 -86 172 172" className="h-[172px] w-[172px]" role="img" aria-label="Orders by status">
        {total === 0 ? (
          <circle cx="0" cy="0" r="65" fill="none" stroke="#E4E4E0" strokeWidth="22" />
        ) : (
          arcs.map(({ slice, path }) => (
            <path
              key={slice.key}
              d={path}
              fill={slice.color}
              fillOpacity={hovered && hovered.key !== slice.key ? 0.45 : 1}
              className="cursor-pointer transition-opacity"
              onMouseEnter={() => setHovered(slice)}
              onMouseLeave={() => setHovered(null)}
            />
          ))
        )}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="tabular text-[24px] font-semibold leading-none text-[#161616]">
          {hovered ? hovered.value : total}
        </span>
        <span className="mt-1 text-[11px] text-[#6E6E6E]">
          {hovered ? hovered.label : total === 1 ? "order" : "orders"}
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. RevenueConversionLine (Dual-axis: Revenue left, Visit-to-paid % right)
// ---------------------------------------------------------------------------

export type DualAxisPoint = {
  day: string;
  cents: number;
  conversionPct: number;
};

export function RevenueConversionLine({ data }: { data: DualAxisPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const width = 460;
  const height = 204;
  const pad = { top: 14, right: 42, bottom: 26, left: 48 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const safe =
    data.length > 0
      ? data
      : [
          { day: "", cents: 0, conversionPct: 0 },
          { day: "", cents: 0, conversionPct: 0 },
        ];

  const maxRev = Math.max(...safe.map((d) => d.cents), 0);
  const maxConv = Math.max(...safe.map((d) => d.conversionPct), 0);
  const revZero = maxRev === 0;
  const convZero = maxConv === 0;

  const x = scaleLinear()
    .domain([0, Math.max(safe.length - 1, 1)])
    .range([pad.left, pad.left + innerW]);
  const yLeft = scaleLinear()
    .domain([0, revZero ? 100_00 : maxRev * 1.15])
    .range([pad.top + innerH, pad.top]);
  const yRight = scaleLinear()
    .domain([0, convZero ? 10 : Math.max(5, maxConv * 1.2)])
    .range([pad.top + innerH, pad.top]);

  const revPts = safe.map((d, i) => [x(i), revZero ? pad.top + innerH : yLeft(d.cents)] as [number, number]);
  const convPts = safe.map((d, i) => [x(i), convZero ? pad.top + innerH : yRight(d.conversionPct)] as [number, number]);

  const lineGen = d3Line<[number, number]>().x((d) => d[0]).y((d) => d[1]).curve(curveMonotoneX);
  const revLine = lineGen(revPts) ?? "";
  const convLine = lineGen(convPts) ?? "";

  const leftTicks = revZero ? [0] : [0, Math.round((maxRev * 1.15) / 2), Math.round(maxRev * 1.15)];
  const rightTop = convZero ? 0 : Math.round(Math.max(5, maxConv * 1.2));
  const rightTicks = convZero ? [0] : [0, Math.round(rightTop / 2), rightTop];

  const hovered = hoverIdx !== null ? safe[hoverIdx] : null;

  return (
    <div
      className="bkm-chart-host flex-1"
      onMouseLeave={() => setHoverIdx(null)}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const relX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * width;
        const clamped = Math.max(pad.left, Math.min(pad.left + innerW, relX));
        const idx = Math.round(((clamped - pad.left) / Math.max(innerW, 1)) * Math.max(safe.length - 1, 0));
        setHoverIdx(idx);
      }}
    >
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[204px] w-full" role="img" aria-label="Revenue and conversion">
        <g className="bkm-cartesian-grid">
          {leftTicks.map((t) => (
            <g key={`l-${t}`}>
              <line x1={pad.left} x2={pad.left + innerW} y1={yLeft(t)} y2={yLeft(t)} />
              <text x={pad.left - 6} y={yLeft(t) + 4} textAnchor="end" className="bkm-axis-label">
                {formatAxisCents(t)}
              </text>
            </g>
          ))}
          {rightTicks.map((t) => (
            <text
              key={`r-${t}`}
              x={pad.left + innerW + 6}
              y={yRight(t) + 4}
              textAnchor="start"
              className="bkm-axis-label"
            >
              {t}%
            </text>
          ))}
        </g>

        <path
          d={revLine}
          fill="none"
          stroke={revZero ? "#C8C8C2" : "var(--chart-1)"}
          strokeWidth="2"
        />
        <path
          d={convLine}
          fill="none"
          stroke={convZero ? "#D4D4CE" : "var(--chart-3)"}
          strokeWidth="1.85"
          strokeDasharray={convZero ? "3 3" : undefined}
        />

        <text x={pad.left} y={height - 6} textAnchor="start" className="bkm-axis-label">
          {formatDay(safe[0]?.day ?? "")}
        </text>
        <text x={pad.left + innerW} y={height - 6} textAnchor="end" className="bkm-axis-label">
          {formatDay(safe[safe.length - 1]?.day ?? "")}
        </text>

        {hoverIdx !== null && revPts[hoverIdx] && convPts[hoverIdx] ? (
          <g>
            <line
              x1={revPts[hoverIdx][0]}
              x2={revPts[hoverIdx][0]}
              y1={pad.top}
              y2={pad.top + innerH}
              stroke="#161616"
              strokeOpacity="0.2"
            />
            <circle cx={revPts[hoverIdx][0]} cy={revPts[hoverIdx][1]} r={3.5} fill="var(--chart-1)" />
            <circle cx={convPts[hoverIdx][0]} cy={convPts[hoverIdx][1]} r={3.5} fill="var(--chart-3)" />
          </g>
        ) : null}
      </svg>

      {hovered && hoverIdx !== null ? (
        <div className="bkm-tooltip absolute right-3 top-2">
          <p className="text-white/75">{formatDay(hovered.day)}</p>
          <p className="font-semibold text-white">Revenue: {formatCents(hovered.cents)}</p>
          <p className="text-white/85">Visit to paid: {hovered.conversionPct.toFixed(1)}%</p>
        </div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. FunnelChart (Horizontal 3-layer smooth ribbon funnel, strictly narrowing)
// ---------------------------------------------------------------------------

export function FunnelChart({
  steps,
  layers = 3,
  color = "var(--chart-1)",
  onHoverStep,
}: {
  steps: FunnelStep[];
  layers?: number;
  color?: string;
  onHoverStep?: (step: (FunnelStep & { index: number; continuationPct: number }) | null) => void;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const width = 680;
  const height = 160;
  const topHeader = 38;
  const ribbonH = height - topHeader - 8;
  const centerY = topHeader + ribbonH / 2;

  const count = Math.max(steps.length, 1);
  const colW = width / count;
  const maxOrdered = Math.max(steps[0]?.ordered ?? 0, 1);
  const allZero = steps.every((s) => s.ordered === 0);

  const buildLayerPath = (scaleFactor: number) => {
    if (steps.length === 0) return "";
    const halfHeights = steps.map((s) => {
      if (allZero) return 3 * scaleFactor;
      const ratio = Math.max(0.035, s.ordered / maxOrdered);
      return (ribbonH * 0.46 * ratio) * scaleFactor;
    });

    const topPoints: [number, number][] = [];
    const botPoints: [number, number][] = [];
    for (let i = 0; i < steps.length; i += 1) {
      const xStart = i * colW;
      const xEnd = (i + 1) * colW;
      const hCurr = halfHeights[i];
      const hNext = halfHeights[Math.min(i + 1, steps.length - 1)];
      if (i === 0) {
        topPoints.push([xStart, centerY - hCurr]);
        botPoints.push([xStart, centerY + hCurr]);
      }
      topPoints.push([xStart + colW * 0.35, centerY - hCurr]);
      botPoints.push([xStart + colW * 0.35, centerY + hCurr]);
      if (i < steps.length - 1) {
        topPoints.push([xEnd - colW * 0.12, centerY - hNext]);
        botPoints.push([xEnd - colW * 0.12, centerY + hNext]);
      } else {
        topPoints.push([xEnd, centerY - hCurr]);
        botPoints.push([xEnd, centerY + hCurr]);
      }
    }

    const lineTop = d3Line<[number, number]>().x((d) => d[0]).y((d) => d[1]).curve(curveMonotoneX)(topPoints) ?? "";
    const reversedBot = [...botPoints].reverse();
    const lineBot = d3Line<[number, number]>().x((d) => d[0]).y((d) => d[1]).curve(curveMonotoneX)(reversedBot) ?? "";
    if (!lineTop || !lineBot) return "";
    return `${lineTop} ${lineBot.replace(/^M/, "L")} Z`;
  };

  const layerScales = Array.from({ length: layers }, (_, idx) => {
    const frac = 1 - idx * (0.52 / Math.max(layers, 1));
    const opacity = allZero ? 0.14 : 0.16 + idx * 0.22;
    return { d: buildLayerPath(frac), opacity };
  });

  return (
    <div
      className="bkm-funnel-host flex-1"
      onMouseLeave={() => {
        setActiveIdx(null);
        onHoverStep?.(null);
      }}
    >
      <div
        className="grid gap-px rounded-t-[8px] border border-b-0 border-[#E4E4E0] bg-[#E4E4E0]"
        style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      >
        {steps.map((step, idx) => {
          const prev = idx === 0 ? step.ordered : steps[idx - 1].ordered;
          const contPct = idx === 0 ? 100 : prev > 0 ? Math.round((step.ordered / prev) * 100) : 0;
          const isHovered = activeIdx === idx;
          return (
            <div
              key={step.key}
              onMouseEnter={() => {
                setActiveIdx(idx);
                onHoverStep?.({ ...step, index: idx, continuationPct: contPct });
              }}
              className={`cursor-default bg-white px-2.5 py-2 transition-colors ${isHovered ? "bg-[#FAFAF8]" : ""}`}
            >
              <p className="truncate text-[11px] font-medium text-[#5C5C5C]">{step.label}</p>
              <div className="mt-0.5 flex items-baseline justify-between gap-1">
                <span className="tabular text-[15px] font-semibold text-[#161616]">{step.ordered}</span>
                {idx > 0 && prev > 0 ? (
                  <span className="tabular text-[10.5px] text-[#6E6E6E]">{contPct}%</span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className="relative rounded-b-[8px] border border-[#E4E4E0] bg-white">
        <svg viewBox={`0 0 ${width} ${height - topHeader}`} className="h-[136px] w-full" role="img" aria-label="Conversion funnel">
          <g transform={`translate(0, ${-topHeader + 4})`}>
            {steps.map((step, i) =>
              i > 0 ? (
                <line
                  key={`div-${step.key}`}
                  x1={i * colW}
                  x2={i * colW}
                  y1={topHeader - 4}
                  y2={height}
                  stroke="#ECECE8"
                  strokeWidth="1"
                />
              ) : null,
            )}
            {layerScales.map((layer, idx) => (
              <path
                key={idx}
                d={layer.d}
                fill={allZero ? "#A8A8A2" : color}
                fillOpacity={layer.opacity}
              />
            ))}
            {activeIdx !== null ? (
              <rect
                x={activeIdx * colW}
                y={topHeader - 4}
                width={colW}
                height={height - topHeader + 4}
                fill="#161616"
                fillOpacity="0.035"
              />
            ) : null}
          </g>
        </svg>

        {/* Invisible hover hit targets over the SVG */}
        <div
          className="absolute inset-0 grid"
          style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
        >
          {steps.map((step, idx) => {
            const prev = idx === 0 ? step.ordered : steps[idx - 1].ordered;
            const contPct = idx === 0 ? 100 : prev > 0 ? Math.round((step.ordered / prev) * 100) : 0;
            return (
              <div
                key={`hit-${step.key}`}
                onMouseEnter={() => {
                  setActiveIdx(idx);
                  onHoverStep?.({ ...step, index: idx, continuationPct: contPct });
                }}
              />
            );
          })}
        </div>

        {activeIdx !== null && steps[activeIdx] ? (
          <div className="bkm-tooltip absolute bottom-2 right-2">
            <span className="font-semibold">{steps[activeIdx].label}:</span>{" "}
            <span>{steps[activeIdx].ordered} ordered</span>{" "}
            <span className="text-white/70">({steps[activeIdx].raw} raw)</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. ProvinceSmallMultiples (Synchronized AreaCharts with syncId + syncY)
// ---------------------------------------------------------------------------

export type ProvinceSeries = {
  province: string;
  cents: number;
  orders?: number;
  byDay: { day: string; cents: number }[];
};

export function ProvinceSmallMultiples({ panels }: { panels: ProvinceSeries[] }) {
  const [syncHoverIdx, setSyncHoverIdx] = useState<number | null>(null);
  const baseGradId = useId();

  const sharedMax = useMemo(() => {
    let m = 0;
    for (const p of panels) {
      for (const d of p.byDay) if (d.cents > m) m = d.cents;
    }
    return m;
  }, [panels]);

  const fivePanelLayout = panels.length === 5;

  return (
    <div
      className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
      onMouseLeave={() => setSyncHoverIdx(null)}
    >
      {panels.map((panel, panelIdx) => {
        const spanFirst = fivePanelLayout && panelIdx === 0 ? "sm:col-span-2 lg:col-span-2" : "";
        const w = 220;
        const h = 68;
        const padY = 6;
        const ptsData = panel.byDay.length > 0 ? panel.byDay : [{ day: "", cents: 0 }, { day: "", cents: 0 }];
        const allZero = sharedMax === 0 || ptsData.every((d) => d.cents === 0);

        const x = scaleLinear().domain([0, Math.max(ptsData.length - 1, 1)]).range([2, w - 2]);
        const y = scaleLinear().domain([0, Math.max(sharedMax, 1)]).range([h - padY, padY]);
        const pts = ptsData.map((d, i) => [x(i), allZero ? h - padY : y(d.cents)] as [number, number]);

        const lPath = d3Line<[number, number]>().x((d) => d[0]).y((d) => d[1]).curve(curveMonotoneX)(pts) ?? "";
        const aPath = !allZero
          ? (d3Area<[number, number]>().x((d) => d[0]).y0(h - 2).y1((d) => d[1]).curve(curveMonotoneX)(pts) ?? "")
          : "";

        const hoverPoint = syncHoverIdx !== null ? ptsData[syncHoverIdx] : null;
        const hoverCoord = syncHoverIdx !== null ? pts[syncHoverIdx] : null;

        return (
          <div
            key={panel.province}
            className={`flex flex-col justify-between rounded-[8px] border border-[#E4E4E0] bg-[#FAFAF8] p-3 ${spanFirst}`}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const rel = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(rect.width, 1)));
              setSyncHoverIdx(Math.round(rel * Math.max(ptsData.length - 1, 0)));
            }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-[12px] font-medium text-[#161616]">{panel.province}</span>
              <span className="tabular text-[12.5px] font-semibold text-[#161616]">
                {hoverPoint ? formatCents(hoverPoint.cents) : formatCents(panel.cents)}
              </span>
            </div>
            <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="mt-2 h-[54px] w-full" aria-hidden>
              <defs>
                <linearGradient id={`${baseGradId}-${panelIdx}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.20" />
                  <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {aPath ? <path d={aPath} fill={`url(#${baseGradId}-${panelIdx})`} /> : null}
              <path
                d={lPath}
                fill="none"
                stroke={allZero ? "#D4D4CE" : "var(--chart-1)"}
                strokeWidth="1.75"
                vectorEffect="non-scaling-stroke"
              />
              {hoverCoord ? (
                <line
                  x1={hoverCoord[0]}
                  x2={hoverCoord[0]}
                  y1={2}
                  y2={h - 2}
                  stroke="#161616"
                  strokeOpacity="0.25"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
            </svg>
            <div className="mt-1 flex items-center justify-between text-[10.5px] text-[#6E6E6E]">
              <span>{hoverPoint ? formatDay(hoverPoint.day) : "Rolling window"}</span>
              <span className="tabular">{panel.orders ?? 0} {(panel.orders ?? 0) === 1 ? "order" : "orders"}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. ChannelRing (224px concentric rings + divided list with % share chips)
// ---------------------------------------------------------------------------

const RING_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export function ChannelRing({
  channels,
  totalVisitors,
}: {
  channels: { source: string; people: number; sharePct: number }[];
  totalVisitors: number;
}) {
  const rings = channels.slice(0, 5);
  const outerMax = 104;
  const ringStep = 14;
  const ringThickness = 9;

  return (
    <div className="flex flex-1 flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="bkm-ring-host mx-auto sm:mx-0">
        <svg viewBox="-112 -112 224 224" className="h-[224px] w-[224px]" role="img" aria-label="Acquisition channels">
          {(rings.length > 0 ? rings : [{ source: "none", people: 0, sharePct: 0 }]).map((ch, idx) => {
            const outerR = outerMax - idx * ringStep;
            const innerR = outerR - ringThickness;
            const trackArc = d3Arc()({
              innerRadius: innerR,
              outerRadius: outerR,
              startAngle: 0,
              endAngle: Math.PI * 2,
            });
            const sweep = Math.max(0, Math.min(1, ch.sharePct / 100)) * Math.PI * 2;
            const valArc =
              sweep > 0
                ? d3Arc().cornerRadius(ringThickness / 2)({
                    innerRadius: innerR,
                    outerRadius: outerR,
                    startAngle: 0,
                    endAngle: Math.max(0.08, sweep),
                  })
                : null;
            return (
              <g key={ch.source}>
                <path d={trackArc ?? ""} fill="#F4F4F1" />
                {valArc ? <path d={valArc} fill={RING_COLORS[idx % RING_COLORS.length]} /> : null}
              </g>
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="tabular text-[22px] font-semibold leading-none text-[#161616]">
            {totalVisitors}
          </span>
          <span className="mt-1 text-[11px] text-[#6E6E6E]">visitors</span>
        </div>
      </div>

      <div className="min-w-0 flex-1 divide-y divide-[#E4E4E0] self-stretch">
        {rings.length === 0 ? (
          <div className="flex h-full items-center py-6 text-[13px] text-[#6E6E6E]">
            No external or direct sessions recorded in this window.
          </div>
        ) : (
          rings.map((ch, idx) => (
            <div key={ch.source} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: RING_COLORS[idx % RING_COLORS.length] }}
                />
                <span className="truncate font-medium text-[#161616]">{ch.source}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 tabular">
                <span className="text-[#5C5C5C]">{ch.people}</span>
                <span className="rounded-[6px] bg-[#F4F4F1] px-2 py-0.5 text-[11.5px] font-medium text-[#161616]">
                  {ch.sharePct}%
                </span>
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 8. EngagementRadar (max-w 264px 5-axis radar + 168px normalized scorecard)
// ---------------------------------------------------------------------------

const RADAR_AXES = [
  { key: "pages", label: "Pages" },
  { key: "views", label: "Views" },
  { key: "cart", label: "Cart" },
  { key: "orders", label: "Orders" },
  { key: "share", label: "Share" },
] as const;

export function EngagementRadar({
  series,
}: {
  series: {
    source: string;
    people: number;
    axes: { pages: number; views: number; cart: number; orders: number; share: number };
  }[];
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const radius = 84;
  const levels = [25, 50, 75, 100];

  const coordFor = (axisIdx: number, val0to100: number): [number, number] => {
    const angle = (Math.PI * 2 * axisIdx) / RADAR_AXES.length - Math.PI / 2;
    const r = (Math.max(0, Math.min(100, val0to100)) / 100) * radius;
    return [Math.cos(angle) * r, Math.sin(angle) * r];
  };

  const active = series[selectedIdx] ?? series[0] ?? null;

  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-4 sm:flex-row">
      <div className="bkm-radar-host mx-auto sm:mx-0">
        <svg viewBox="-126 -120 252 240" className="h-full w-full" role="img" aria-label="Source engagement radar">
          {/* Concentric pentagons */}
          {levels.map((lvl) => {
            const pts = RADAR_AXES.map((_, idx) => coordFor(idx, lvl).join(",")).join(" ");
            return <polygon key={lvl} points={pts} fill="none" stroke="#E4E4E0" strokeWidth="1" />;
          })}

          {/* Axis spokes + labels */}
          {RADAR_AXES.map((axis, idx) => {
            const [ex, ey] = coordFor(idx, 100);
            const [lx, ly] = coordFor(idx, 122);
            return (
              <g key={axis.key}>
                <line x1={0} y1={0} x2={ex} y2={ey} stroke="#E4E4E0" strokeWidth="1" />
                <text
                  x={lx}
                  y={ly + 3}
                  textAnchor="middle"
                  className="fill-[#5C5C5C] text-[10.5px] font-medium"
                >
                  {axis.label}
                </text>
              </g>
            );
          })}

          {/* Polygons */}
          {series.slice(0, 3).map((item, sIdx) => {
            const pts = RADAR_AXES.map((axis, aIdx) =>
              coordFor(aIdx, item.axes[axis.key]).join(","),
            ).join(" ");
            const stroke = RING_COLORS[sIdx % RING_COLORS.length];
            const isSelected = sIdx === selectedIdx;
            return (
              <polygon
                key={item.source}
                points={pts}
                fill={stroke}
                fillOpacity={isSelected ? 0.18 : 0.06}
                stroke={stroke}
                strokeWidth={isSelected ? 2 : 1.25}
              />
            );
          })}
        </svg>
      </div>

      <div className="w-full shrink-0 sm:w-[168px]">
        {series.length === 0 ? (
          <div className="rounded-[8px] border border-[#E4E4E0] bg-[#FAFAF8] p-3 text-[12px] text-[#6E6E6E]">
            0 active sources
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1">
              {series.slice(0, 3).map((s, idx) => (
                <button
                  key={s.source}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`truncate rounded-[6px] px-2 py-1 text-[11px] font-medium transition-colors ${
                    idx === selectedIdx
                      ? "bg-[#161616] text-white"
                      : "bg-[#F4F4F1] text-[#5C5C5C] hover:text-[#161616]"
                  }`}
                >
                  {s.source}
                </button>
              ))}
            </div>
            {active ? (
              <dl className="divide-y divide-[#E4E4E0] rounded-[8px] border border-[#E4E4E0] bg-[#FAFAF8] px-3 py-1.5 text-[12px]">
                {RADAR_AXES.map((axis) => (
                  <div key={axis.key} className="flex items-center justify-between py-1">
                    <dt className="text-[#5C5C5C]">{axis.label}</dt>
                    <dd className="tabular font-semibold text-[#161616]">{active.axes[axis.key]}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 9. CountryMap (World choropleth: 75/40/15/1% of peak, zero countries grey)
// ---------------------------------------------------------------------------

type GeoCountryFeature = {
  id?: string | number;
  properties?: { name?: string };
  type: "Feature";
  geometry: unknown;
};

export function CountryMap({
  countries,
}: {
  countries: { code: string; name: string; visitors: number }[];
}) {
  const [hovered, setHovered] = useState<{ name: string; visitors: number } | null>(null);

  const byIso2 = useMemo(() => {
    const map = new Map<string, { name: string; visitors: number }>();
    for (const c of countries) {
      map.set(c.code.toUpperCase(), { name: c.name, visitors: c.visitors });
    }
    return map;
  }, [countries]);

  const peak = Math.max(...countries.map((c) => c.visitors), 0);

  const geoPaths = useMemo(() => {
    const topo = worldAtlas as unknown as Topology<{ countries: GeometryCollection }>;
    const fc = feature(topo, topo.objects.countries) as unknown as { features: GeoCountryFeature[] };
    const projection = geoNaturalEarth1().fitSize([520, 232], fc as never);
    const pathGen = geoPath(projection);
    return fc.features
      .filter((f) => String(f.id) !== "010") // exclude Antarctica for tighter operational framing
      .map((f, idx) => {
        const rawId = String(f.id ?? "").padStart(3, "0");
        const mapped = NUMERIC_TO_ISO2[rawId];
        const d = pathGen(f as never) ?? "";
        return {
          key: `${rawId}-${idx}`,
          iso2: mapped?.code ?? "",
          fallbackName: mapped?.name ?? f.properties?.name ?? "Region",
          d,
        };
      });
  }, []);

  const fillFor = (visitors: number) => {
    if (peak <= 0 || visitors <= 0) return "var(--bkm-scale-empty)";
    const ratio = visitors / peak;
    if (ratio >= 0.75) return "var(--bkm-scale-top)";
    if (ratio >= 0.4) return "var(--bkm-scale-high)";
    if (ratio >= 0.15) return "var(--bkm-scale-mid)";
    return "var(--bkm-scale-low)";
  };

  const topFour = countries.filter((c) => c.visitors > 0).slice(0, 4);

  return (
    <div className="bkm-choropleth-host flex flex-1 flex-col justify-between gap-3">
      <div className="relative" onMouseLeave={() => setHovered(null)}>
        <svg viewBox="0 0 520 226" className="h-[200px] w-full" role="img" aria-label="Visitors by country">
          {geoPaths.map((g) => {
            const match = g.iso2 ? byIso2.get(g.iso2) : undefined;
            const vis = match?.visitors ?? 0;
            return (
              <path
                key={g.key}
                d={g.d}
                fill={fillFor(vis)}
                stroke="#FFFFFF"
                strokeWidth="0.55"
                className="transition-opacity hover:opacity-80"
                onMouseEnter={() =>
                  setHovered({
                    name: match?.name ?? g.fallbackName,
                    visitors: vis,
                  })
                }
              />
            );
          })}
        </svg>

        {hovered ? (
          <div className="bkm-tooltip absolute left-3 top-2">
            <span className="font-semibold">{hovered.name}:</span>{" "}
            <span>
              {hovered.visitors} {hovered.visitors === 1 ? "visitor" : "visitors"}
            </span>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {topFour.length === 0 ? (
          <span className="rounded-[6px] bg-[#F4F4F1] px-2.5 py-1 text-[11.5px] text-[#6E6E6E]">
            0 countries with sessions
          </span>
        ) : (
          topFour.map((c) => (
            <span
              key={c.code}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E4E4E0] bg-[#FAFAF8] px-2.5 py-1 text-[11.5px] text-[#161616]"
            >
              <span className="font-semibold">{c.code}</span>
              <span className="text-[#5C5C5C]">{c.name}</span>
              <span className="tabular font-semibold text-[#161616]">{c.visitors}</span>
            </span>
          ))
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 10. RankedBars (Top shop pages with share % of all shop pageviews)
// ---------------------------------------------------------------------------

export function RankedBars({
  rows,
}: {
  rows: { path: string; views: number; sharePct: number }[];
}) {
  const maxViews = Math.max(...rows.map((r) => r.views), 1);

  if (rows.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center py-10 text-[13px] text-[#6E6E6E]">
        0 storefront pageviews in this window
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col justify-center space-y-2.5">
      {rows.map((row) => {
        const pctWidth = Math.max(3, Math.round((row.views / maxViews) * 100));
        return (
          <div key={row.path} className="space-y-1">
            <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
              <span className="truncate font-mono text-[12px] text-[#161616]">{row.path}</span>
              <span className="shrink-0 tabular text-[#5C5C5C]">
                <strong className="font-semibold text-[#161616]">{row.views}</strong> · {row.sharePct}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F4F4F1]">
              <div
                className="h-full rounded-full bg-[var(--chart-1)]"
                style={{ width: `${pctWidth}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 11. SolidArcGauge (zones 0-35 green, 35-75 amber, 75-100 red, explicit height)
// ---------------------------------------------------------------------------

export function SolidArcGauge({
  label,
  value,
  max,
  display,
}: {
  label: string;
  value: number | null;
  max: number;
  display: string;
}) {
  const startAngle = -Math.PI * 0.62;
  const endAngle = Math.PI * 0.62;
  const span = endAngle - startAngle;

  const zoneArc = (fromPct: number, toPct: number) =>
    d3Arc()({
      innerRadius: 42,
      outerRadius: 52,
      startAngle: startAngle + span * fromPct,
      endAngle: startAngle + span * toPct,
    }) ?? "";

  const ratio = value === null ? null : Math.max(0, Math.min(1, value / Math.max(max, 1)));
  const activeColor =
    ratio === null
      ? "#9E9E98"
      : ratio <= 0.35
        ? "var(--bkm-zone-ok)"
        : ratio <= 0.75
          ? "var(--bkm-zone-warn)"
          : "var(--bkm-zone-crit)";

  const needleAngle = ratio !== null ? startAngle + span * ratio - Math.PI / 2 : null;
  const markerX = needleAngle !== null ? Math.cos(needleAngle) * 47 : 0;
  const markerY = needleAngle !== null ? Math.sin(needleAngle) * 47 : 0;

  return (
    <div className="bkm-gauge-host rounded-[8px] border border-[#E4E4E0] bg-[#FAFAF8] px-2 py-3">
      <svg viewBox="-68 -62 136 80" className="bkm-gauge-svg" role="img" aria-label={label}>
        <path d={zoneArc(0, 0.345)} fill="var(--bkm-zone-ok)" fillOpacity={ratio === null ? 0.22 : 0.88} />
        <path d={zoneArc(0.355, 0.745)} fill="var(--bkm-zone-warn)" fillOpacity={ratio === null ? 0.22 : 0.88} />
        <path d={zoneArc(0.755, 1)} fill="var(--bkm-zone-crit)" fillOpacity={ratio === null ? 0.22 : 0.88} />
        {ratio !== null ? (
          <circle
            cx={markerX}
            cy={markerY}
            r={6}
            fill="#161616"
            stroke="#FFFFFF"
            strokeWidth={2}
          />
        ) : null}
        <text
          x="0"
          y="4"
          textAnchor="middle"
          className="tabular text-[16px] font-semibold"
          fill={ratio === null ? "#6E6E6E" : activeColor}
        >
          {display}
        </text>
      </svg>
      <p className="mt-1 text-center text-[11.5px] font-medium text-[#5C5C5C]">{label}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 12. TicketCalendarHeatmap (26 Sunday-aligned weeks, tooltip "tickets")
// ---------------------------------------------------------------------------

export function TicketCalendarHeatmap({
  days,
}: {
  days: { day: string; count: number; future?: boolean }[];
}) {
  const [hovered, setHovered] = useState<{ day: string; count: number } | null>(null);

  const padded = useMemo(() => {
    if (days.length >= 182) return days.slice(days.length - 182);
    const padCount = 182 - days.length;
    const prefix: { day: string; count: number; future?: boolean }[] = Array.from(
      { length: padCount },
      (_, i) => ({ day: `p-${i}`, count: 0, future: false }),
    );
    return [...prefix, ...days];
  }, [days]);

  const maxCount = Math.max(...padded.map((d) => d.count), 0);

  const cellColor = (count: number, future?: boolean) => {
    if (future) return "#F7F7F5";
    if (count <= 0 || maxCount <= 0) return "var(--bkm-scale-empty)";
    const r = count / maxCount;
    if (r >= 0.75) return "var(--bkm-scale-top)";
    if (r >= 0.45) return "var(--bkm-scale-high)";
    if (r >= 0.2) return "var(--bkm-scale-mid)";
    return "var(--bkm-scale-low)";
  };

  const weeks = Array.from({ length: 26 }, (_, w) => padded.slice(w * 7, w * 7 + 7));
  const dowLabels = ["Sun", "", "Tue", "", "Thu", "", "Sat"];

  return (
    <div className="bkm-heatmap-host flex flex-1 flex-col justify-between gap-3" onMouseLeave={() => setHovered(null)}>
      <div className="flex items-start gap-2">
        <div className="grid grid-rows-7 gap-[3px] pt-0.5 text-[10px] leading-[12px] text-[#6E6E6E]">
          {dowLabels.map((lbl, idx) => (
            <span key={idx} className="h-[12px] pr-1">
              {lbl}
            </span>
          ))}
        </div>
        <div className="grid flex-1 grid-cols-[repeat(26,minmax(10px,1fr))] gap-[3px]">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
              {week.map((cell, dIdx) => (
                <div
                  key={`${wIdx}-${dIdx}`}
                  onMouseEnter={() => {
                    if (!cell.future) setHovered({ day: cell.day, count: cell.count });
                  }}
                  className="aspect-square min-h-[11px] rounded-[2.5px] transition-transform hover:scale-110"
                  style={{ backgroundColor: cellColor(cell.count, cell.future) }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#6E6E6E]">
        <span className="tabular">
          {hovered
            ? `${hovered.count} ${hovered.count === 1 ? "ticket" : "tickets"} on ${formatDay(hovered.day)}`
            : "26 Sunday-aligned weeks"}
        </span>
        <span className="bkm-heatmap-legend">
          <span>0</span>
          <span className="bkm-heatmap-legend-swatch" style={{ backgroundColor: "var(--bkm-scale-empty)" }} />
          <span className="bkm-heatmap-legend-swatch" style={{ backgroundColor: "var(--bkm-scale-low)" }} />
          <span className="bkm-heatmap-legend-swatch" style={{ backgroundColor: "var(--bkm-scale-mid)" }} />
          <span className="bkm-heatmap-legend-swatch" style={{ backgroundColor: "var(--bkm-scale-high)" }} />
          <span className="bkm-heatmap-legend-swatch" style={{ backgroundColor: "var(--bkm-scale-top)" }} />
          <span>Peak</span>
        </span>
      </div>
    </div>
  );
}
