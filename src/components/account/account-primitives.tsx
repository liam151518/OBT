const STATUS_LABELS: Record<string, { label: string; style: "solid" | "bone" | "muted" }> = {
  pending: { label: "Awaiting payment", style: "muted" },
  pending_payment: { label: "Awaiting payment", style: "muted" },
  paid: { label: "Paid", style: "bone" },
  packing: { label: "Packing", style: "solid" },
  shipped: { label: "In transit", style: "solid" },
  delivered: { label: "Delivered", style: "bone" },
  cancelled: { label: "Cancelled", style: "muted" },
  refunded: { label: "Refunded", style: "muted" },
  refund_needed: { label: "Refund review", style: "solid" },
  open: { label: "Open", style: "solid" },
  waiting: { label: "Replied", style: "bone" },
  closed: { label: "Resolved", style: "muted" },
};

export function AccountStatusBadge({ status }: { status: string }) {
  const meta = STATUS_LABELS[status] ?? { label: status, style: "muted" as const };
  const cls =
    meta.style === "solid"
      ? "bg-ink text-white"
      : meta.style === "bone"
        ? "bg-bone text-ink ring-1 ring-black/12"
        : "bg-[#F8F7F4] text-ink/65 ring-1 ring-black/10";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${cls}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          meta.style === "solid" ? "bg-white" : "bg-ink/70"
        }`}
      />
      <span>{meta.label}</span>
    </span>
  );
}

const STEPS = [
  { key: "placed", label: "Placed" },
  { key: "paid", label: "Paid" },
  { key: "packing", label: "Packing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
] as const;

export function AccountOrderTimeline({ status }: { status: string }) {
  if (status === "cancelled" || status === "refunded") {
    return (
      <div className="flex items-center justify-between text-xs text-ink/65">
        <span>Order status</span>
        <AccountStatusBadge status={status} />
      </div>
    );
  }

  const activeIdx =
    status === "delivered"
      ? 4
      : status === "shipped"
        ? 3
        : status === "packing"
          ? 2
          : status === "paid"
            ? 1
            : 0;

  return (
    <div>
      <div className="grid grid-cols-5 gap-1.5">
        {STEPS.map((step, idx) => {
          const done = idx <= activeIdx;
          const current = idx === activeIdx;
          return (
            <div key={step.key} className="space-y-1.5">
              <div
                className={`h-1.5 rounded-full transition-all ${
                  done ? "bg-ink" : "bg-black/10"
                } ${current ? "ring-2 ring-ink/20 ring-offset-1 ring-offset-[#F8F7F4]" : ""}`}
              />
              <div className="flex items-center justify-between">
                <span
                  className={`text-[11px] ${
                    current
                      ? "font-bold text-ink"
                      : done
                        ? "font-medium text-ink/80"
                        : "text-ink/45"
                  }`}
                >
                  {step.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
