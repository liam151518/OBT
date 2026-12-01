export function Spark({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  const d = values.map((value, index) => `${index === 0 ? "M" : "L"} ${index * (120 / Math.max(values.length - 1, 1))} ${40 - (value / max) * 36}`).join(" ");
  return (
    <svg viewBox="0 0 120 50" className="h-[50px] w-full" aria-hidden>
      <path d={d || "M0 40 L120 40"} fill="none" stroke="var(--chart-1)" strokeWidth="2" />
    </svg>
  );
}

export function RevenueChart({ current, previous }: { current: number[]; previous: number[] }) {
  const max = Math.max(...current, ...previous, 1);
  const step = 280 / Math.max(current.length - 1, 1);
  const line = (values: number[]) => values.map((value, index) => `${index === 0 ? "M" : "L"} ${index * step} ${120 - (value / max) * 100}`).join(" ");
  return (
    <svg viewBox="0 0 280 140" className="h-40 w-full" role="img" aria-label="Revenue">
      <path d={line(previous)} fill="none" stroke="var(--chart-2)" strokeOpacity="0.35" strokeWidth="8" />
      <path d={line(current)} fill="none" stroke="var(--chart-1)" strokeWidth="2" />
    </svg>
  );
}

export function Donut({ parts }: { parts: { label: string; value: number }[] }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  let angle = 0;
  const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
  return (
    <svg viewBox="0 0 172 172" className="h-[172px] w-[172px]" role="img" aria-label="Orders">
      {total === 0 ? <circle cx="86" cy="86" r="60" fill="none" stroke="#E4E4E0" strokeWidth="16" /> : null}
      {parts.map((part, index) => {
        const sweep = total ? (part.value / total) * Math.PI * 2 : 0;
        const start = angle;
        angle += sweep;
        const large = sweep > Math.PI ? 1 : 0;
        const a = [86 + 60 * Math.cos(start), 86 + 60 * Math.sin(start)];
        const b = [86 + 60 * Math.cos(start + sweep), 86 + 60 * Math.sin(start + sweep)];
        return <path key={part.label} d={`M ${a[0]} ${a[1]} A 60 60 0 ${large} 1 ${b[0]} ${b[1]}`} fill="none" stroke={colors[index % colors.length]} strokeWidth="16" />;
      })}
      <text x="86" y="90" textAnchor="middle" className="fill-[#161616] text-sm">{total}</text>
    </svg>
  );
}

export function Funnel({ steps }: { steps: { label: string; ordered: number; raw: number }[] }) {
  const max = Math.max(...steps.map((step) => step.ordered), 1);
  return (
    <div className="grid gap-1">
      {steps.map((step) => (
        <div key={step.label} title={`${step.label}: ordered ${step.ordered}, raw ${step.raw}`} className="h-8 rounded bg-[#C2410C]/80 text-white" style={{ width: `${Math.max(8, (step.ordered / max) * 100)}%` }}>
          <span className="px-2 text-xs leading-8">{step.label} {step.ordered}</span>
        </div>
      ))}
    </div>
  );
}
