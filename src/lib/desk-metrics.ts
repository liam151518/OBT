export const RECOGNISED_STATUSES = ["paid", "packing", "shipped", "delivered"] as const;

export function deltaPill(current: number, previous: number | null) {
  if (previous === null || previous === 0) return "—";
  const change = Math.round(((current - previous) / previous) * 100);
  if (change > 0) return `+${change}%`;
  return `${change}%`;
}

export function trendLine(values: number[]) {
  const n = values.length;
  if (n === 0) return [];
  const xs = values.map((_, index) => index);
  const xMean = xs.reduce((sum, value) => sum + value, 0) / n;
  const yMean = values.reduce((sum, value) => sum + value, 0) / n;
  const denom = xs.reduce((sum, value) => sum + (value - xMean) ** 2, 0);
  const slope = denom === 0 ? 0 : xs.reduce((sum, value, index) => sum + (value - xMean) * (values[index] - yMean), 0) / denom;
  const intercept = yMean - slope * xMean;
  return values.map((_, index) => Math.max(0, intercept + slope * index));
}

export type FunnelStep = { key: string; label: string; raw: number; ordered: number };

export function orderedFunnel(steps: { key: string; label: string; people: Set<string> }[]): FunnelStep[] {
  let remaining = new Set(steps[0]?.people ?? []);
  return steps.map((step, index) => {
    if (index === 0) remaining = new Set(step.people);
    else remaining = new Set([...remaining].filter((id) => step.people.has(id)));
    return { key: step.key, label: step.label, raw: step.people.size, ordered: remaining.size };
  });
}
