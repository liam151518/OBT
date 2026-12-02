export const RECOGNISED_STATUSES = ["paid", "packing", "shipped", "delivered"] as const;

export type DeltaBadge = {
  text: string;
  tone: "positive" | "negative" | "neutral";
  hasPrior: boolean;
};

export function deltaMeta(current: number, previous: number | null | undefined): DeltaBadge {
  if (previous === null || previous === undefined || previous === 0) {
    return { text: "No prior", tone: "neutral", hasPrior: false };
  }
  const change = Math.round(((current - previous) / previous) * 100);
  if (change > 0) return { text: `+${change}%`, tone: "positive", hasPrior: true };
  if (change < 0) return { text: `${change}%`, tone: "negative", hasPrior: true };
  return { text: "0%", tone: "neutral", hasPrior: true };
}

export function deltaPill(current: number, previous: number | null | undefined) {
  const meta = deltaMeta(current, previous);
  return meta.hasPrior ? meta.text : "No prior";
}

export function trendLine(values: number[]) {
  const n = values.length;
  if (n === 0) return [];
  if (values.every((v) => v === 0)) return values.map(() => 0);
  const xs = values.map((_, index) => index);
  const xMean = xs.reduce((sum, value) => sum + value, 0) / n;
  const yMean = values.reduce((sum, value) => sum + value, 0) / n;
  const denom = xs.reduce((sum, value) => sum + (value - xMean) ** 2, 0);
  const slope = denom === 0 ? 0 : xs.reduce((sum, value, index) => sum + (value - xMean) * (values[index] - yMean), 0) / denom;
  const intercept = yMean - slope * xMean;
  return values.map((_, index) => Math.max(0, intercept + slope * index));
}

export type FunnelStep = {
  key: string;
  label: string;
  raw: number;
  ordered: number;
  previousOrdered?: number | null;
};

export function orderedFunnel(
  steps: { key: string; label: string; people: Set<string>; previousPeople?: Set<string> }[],
): FunnelStep[] {
  let remaining = new Set(steps[0]?.people ?? []);
  let prevRemaining = steps[0]?.previousPeople ? new Set(steps[0].previousPeople) : null;

  return steps.map((step, index) => {
    if (index === 0) {
      remaining = new Set(step.people);
      prevRemaining = step.previousPeople ? new Set(step.previousPeople) : null;
    } else {
      remaining = new Set([...remaining].filter((id) => step.people.has(id)));
      if (prevRemaining && step.previousPeople) {
        prevRemaining = new Set([...prevRemaining].filter((id) => step.previousPeople!.has(id)));
      } else {
        prevRemaining = null;
      }
    }
    return {
      key: step.key,
      label: step.label,
      raw: step.people.size,
      ordered: remaining.size,
      previousOrdered: prevRemaining ? prevRemaining.size : null,
    };
  });
}

export function normalizeOrderedSteps(
  steps: { key?: string; label: string; ordered: number; raw: number; previousOrdered?: number | null }[],
): FunnelStep[] {
  let ceiling = Infinity;
  return steps.map((step, index) => {
    const clamped = index === 0 ? Math.max(0, step.ordered) : Math.max(0, Math.min(ceiling, step.ordered));
    ceiling = clamped;
    return {
      key: step.key ?? step.label.toLowerCase().replace(/\s+/g, "_"),
      label: step.label,
      ordered: clamped,
      raw: Math.max(0, step.raw),
      previousOrdered: step.previousOrdered ?? null,
    };
  });
}

export function steepestDropOff(steps: FunnelStep[]): { from: string; to: string; dropPct: number } | null {
  let worst: { from: string; to: string; dropPct: number } | null = null;
  for (let i = 1; i < steps.length; i += 1) {
    const prev = steps[i - 1].ordered;
    const curr = steps[i].ordered;
    if (prev <= 0) continue;
    const dropPct = Math.round(((prev - curr) / prev) * 100);
    if (!worst || dropPct > worst.dropPct) {
      worst = { from: steps[i - 1].label, to: steps[i].label, dropPct };
    }
  }
  return worst;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) return (sorted[mid - 1] + sorted[mid]) / 2;
  return sorted[mid];
}
