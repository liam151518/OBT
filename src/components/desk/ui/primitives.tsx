"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { loyaltyMeta } from "@/lib/loyalty";

export type PillTone = "neutral" | "info" | "success" | "warning" | "danger";

const TONE_STYLES: Record<PillTone, { wrap: string; dot: string }> = {
  neutral: {
    wrap: "bg-[#F4F4F1] text-[#5C5C5C] ring-1 ring-inset ring-[#E4E4E0]",
    dot: "bg-[#6E6E6E]",
  },
  info: {
    wrap: "bg-[#EFF6FF] text-[#1E40AF] ring-1 ring-inset ring-[#BFDBFE]",
    dot: "bg-[#1D4ED8]",
  },
  success: {
    wrap: "bg-[#F0FDF4] text-[#166534] ring-1 ring-inset ring-[#BBF7D0]",
    dot: "bg-[#15803D]",
  },
  warning: {
    wrap: "bg-[#FFFBEB] text-[#92400E] ring-1 ring-inset ring-[#FDE68A]",
    dot: "bg-[#B45309]",
  },
  danger: {
    wrap: "bg-[#FEF2F2] text-[#991B1B] ring-1 ring-inset ring-[#FECACA]",
    dot: "bg-[#B91C1C]",
  },
};

const STATUS_MAP: Record<string, { label: string; tone: PillTone }> = {
  pending: { label: "Awaiting payment", tone: "warning" },
  pending_payment: { label: "Awaiting payment", tone: "warning" },
  paid: { label: "Paid", tone: "info" },
  packing: { label: "Packing", tone: "info" },
  shipped: { label: "Shipped", tone: "info" },
  delivered: { label: "Delivered", tone: "success" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  refunded: { label: "Refunded", tone: "neutral" },
  refund_needed: { label: "Refund needed", tone: "danger" },
  open: { label: "Open", tone: "warning" },
  waiting: { label: "Waiting on buyer", tone: "info" },
  closed: { label: "Closed", tone: "neutral" },
  published: { label: "Live", tone: "success" },
  rejected: { label: "Not published", tone: "neutral" },
  review_pending: { label: "To read", tone: "warning" },
  live: { label: "Live", tone: "success" },
  on_now: { label: "On now", tone: "success" },
  scheduled: { label: "Scheduled", tone: "info" },
  off: { label: "Off", tone: "neutral" },
  draft: { label: "Draft", tone: "warning" },
  archived: { label: "Archived", tone: "neutral" },
  active: { label: "Active", tone: "success" },
  paused: { label: "Paused", tone: "warning" },
  requested: { label: "Requested", tone: "warning" },
};

export function StatusPill({
  status,
  label,
  tone,
}: {
  status: string;
  label?: string;
  tone?: PillTone;
}) {
  const mapped = STATUS_MAP[status] ?? { label: status.replace(/_/g, " "), tone: "neutral" as const };
  const resolvedTone = tone ?? mapped.tone;
  const resolvedLabel = label ?? mapped.label;
  const style = TONE_STYLES[resolvedTone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium whitespace-nowrap ${style.wrap}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden />
      <span>{resolvedLabel}</span>
    </span>
  );
}

export function LoyaltyBadge({
  paidOrders,
  lastPaidAt,
}: {
  paidOrders: number;
  lastPaidAt: number | null;
}) {
  const meta = loyaltyMeta(paidOrders, lastPaidAt);
  return <StatusPill status={meta.word.toLowerCase()} label={meta.word} tone={meta.tone} />;
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5C5C5C] transition-colors hover:text-[#161616]"
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
        <path d="M10 3.5 5.5 8 10 12.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{label}</span>
    </Link>
  );
}

export type SegmentedOption = {
  value: string;
  label: string;
  count?: number;
  href?: string;
};

export function Segmented({
  options,
  value,
  onChange,
}: {
  options: SegmentedOption[];
  value: string;
  onChange?: (next: string) => void;
}) {
  return (
    <div
      role="tablist"
      className="inline-flex flex-wrap items-center gap-0.5 rounded-[8px] border border-[#E4E4E0] bg-[#F4F4F1] p-0.5"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const cls = `inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[12.5px] font-medium transition-all ${
          active
            ? "bg-white text-[#161616] shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-[#E4E4E0]"
            : "text-[#5C5C5C] hover:text-[#161616]"
        }`;
        const inner = (
          <>
            <span>{opt.label}</span>
            {typeof opt.count === "number" ? (
              <span
                className={`tabular rounded-[5px] px-1.5 py-0.2 text-[11px] ${
                  active ? "bg-[#F4F4F1] text-[#161616]" : "bg-black/5 text-[#6E6E6E]"
                }`}
              >
                {opt.count}
              </span>
            ) : null}
          </>
        );
        if (opt.href) {
          return (
            <Link key={opt.value} href={opt.href} role="tab" aria-selected={active} className={cls}>
              {inner}
            </Link>
          );
        }
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(opt.value)}
            className={cls}
          >
            {inner}
          </button>
        );
      })}
    </div>
  );
}

export type SelectOption = {
  value: string;
  label: string;
};

export function SelectMenu({
  name,
  options,
  value,
  defaultValue,
  onChange,
  variant = "desk",
  ariaLabel,
}: {
  name?: string;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (next: string) => void;
  variant?: "desk" | "store";
  ariaLabel?: string;
}) {
  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue ?? options[0]?.value ?? "");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  const selectedValue = isControlled ? value : internal;
  const selectedOption = options.find((o) => o.value === selectedValue) ?? options[0];

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const choose = (nextVal: string) => {
    if (!isControlled) setInternal(nextVal);
    onChange?.(nextVal);
    setOpen(false);
  };

  const btnCls =
    variant === "store"
      ? "flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-black/15 bg-white px-3.5 text-left text-sm text-[#0E0E0E] outline-none transition focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/25"
      : "flex h-9 w-full items-center justify-between gap-2 rounded-[8px] border border-[#E4E4E0] bg-white px-3 text-left text-[13px] text-[#161616] outline-none transition focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/20";

  return (
    <div ref={wrapRef} className="relative">
      {name ? <input type="hidden" name={name} value={selectedValue} /> : null}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => {
          const idx = Math.max(
            0,
            options.findIndex((o) => o.value === selectedValue),
          );
          setHighlight(idx);
          setOpen((o) => !o);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            if (!open) setOpen(true);
            else setHighlight((h) => (h + 1) % Math.max(options.length, 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (!open) setOpen(true);
            else setHighlight((h) => (h - 1 + options.length) % Math.max(options.length, 1));
          } else if (e.key === "Enter" && open && options[highlight]) {
            e.preventDefault();
            choose(options[highlight].value);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className={btnCls}
      >
        <span className="truncate">{selectedOption?.label ?? selectedValue}</span>
        <svg
          viewBox="0 0 16 16"
          className={`h-3.5 w-3.5 shrink-0 text-[#6E6E6E] transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          aria-hidden
        >
          <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <ul
          role="listbox"
          className={`absolute left-0 right-0 z-40 mt-1 max-h-60 overflow-y-auto border border-[#E4E4E0] bg-white py-1 shadow-[0_12px_32px_rgba(0,0,0,0.12)] ${
            variant === "store" ? "rounded-xl" : "rounded-[8px]"
          }`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === selectedValue;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onMouseEnter={() => setHighlight(idx)}
                  onClick={() => choose(opt.value)}
                  className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[13px] ${
                    idx === highlight ? "bg-[#F4F4F1] text-[#161616]" : "text-[#161616]"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected ? (
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C2410C]" aria-hidden />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

export function SwitchToggle({
  name,
  checked,
  defaultChecked,
  onChange,
  label,
}: {
  name?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (next: boolean) => void;
  label?: string;
}) {
  const isControlled = checked !== undefined;
  const [internal, setInternal] = useState(Boolean(defaultChecked));
  const active = isControlled ? checked : internal;

  const toggle = () => {
    const next = !active;
    if (!isControlled) setInternal(next);
    onChange?.(next);
  };

  return (
    <div className="inline-flex items-center gap-2.5">
      {name ? <input type="hidden" name={name} value={active ? "on" : ""} /> : null}
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-label={label}
        onClick={toggle}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#C2410C]/35 ${
          active ? "bg-[#C2410C]" : "bg-[#D4D4CE]"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            active ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
      {label ? (
        <span onClick={toggle} className="cursor-pointer text-[13px] font-medium text-[#161616]">
          {label}
        </span>
      ) : null}
    </div>
  );
}

export function DeskNumber({
  name,
  value,
  defaultValue = 0,
  min = 0,
  max = 999_999,
  step = 1,
  prefix,
  suffix,
  onChange,
}: {
  name?: string;
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  prefix?: string;
  suffix?: string;
  onChange?: (next: number) => void;
}) {
  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue);
  const current = isControlled ? value : internal;
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? String(current);

  const commit = (raw: string) => {
    const parsed = raw.trim() === "" || raw === "." ? current : Number(raw);
    const clamped = Math.min(max, Math.max(min, Number.isNaN(parsed) ? current : parsed));
    const rounded = Number(clamped.toFixed(2));
    if (!isControlled) setInternal(rounded);
    onChange?.(rounded);
    setDraft(null);
  };

  const nudge = (direction: 1 | -1) => {
    const base = draft !== null && draft.trim() !== "" && !Number.isNaN(Number(draft)) ? Number(draft) : current;
    commit(String(base + direction * step));
  };

  return (
    <div className="flex h-11 w-full items-center overflow-hidden rounded-[8px] border border-[#E4E4E0] bg-white focus-within:border-[#161616] focus-within:ring-2 focus-within:ring-[#161616]/15">
      <button
        type="button"
        onClick={() => nudge(-1)}
        aria-label="Decrease"
        className="grid h-full w-10 shrink-0 place-items-center border-r border-[#E4E4E0] text-[#5C5C5C] hover:bg-[#F4F4F1] hover:text-[#161616]"
      >
        −
      </button>
      <div className="flex min-w-0 flex-1 items-center gap-1 px-3 text-[14px]">
        {prefix ? <span className="shrink-0 text-[#6E6E6E]">{prefix}</span> : null}
        <input
          name={name}
          inputMode="decimal"
          value={shown}
          onFocus={(event) => {
            setDraft(String(current));
            requestAnimationFrame(() => event.target.select());
          }}
          onChange={(event) => {
            const next = event.target.value.replace(/[^\d.]/g, "");
            setDraft(next);
          }}
          onBlur={() => commit(draft ?? String(current))}
          className="tabular min-w-0 flex-1 bg-transparent font-medium text-[#161616] outline-none"
        />
        {suffix ? <span className="shrink-0 text-[#6E6E6E]">{suffix}</span> : null}
      </div>
      <button
        type="button"
        onClick={() => nudge(1)}
        aria-label="Increase"
        className="grid h-full w-10 shrink-0 place-items-center border-l border-[#E4E4E0] text-[#5C5C5C] hover:bg-[#F4F4F1] hover:text-[#161616]"
      >
        +
      </button>
    </div>
  );
}

export function CopyButton({ text, label = "Copy address" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          setCopied(false);
        }
      }}
      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#E4E4E0] bg-white px-2.5 text-[12px] font-medium text-[#161616] transition hover:bg-[#F4F4F1]"
    >
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}

export function ConfirmDelete({
  onConfirm,
  label = "Delete",
}: {
  onConfirm: () => void | Promise<void>;
  label?: string;
}) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!armed) {
    return (
      <button
        type="button"
        onClick={() => setArmed(true)}
        className="inline-flex h-8 items-center rounded-[8px] border border-[#E4E4E0] bg-white px-2.5 text-[12px] font-medium text-[#991B1B] transition hover:bg-[#FEF2F2]"
      >
        {label}
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await onConfirm();
          } finally {
            setBusy(false);
            setArmed(false);
          }
        }}
        className="inline-flex h-8 items-center rounded-[8px] bg-[#B91C1C] px-2.5 text-[12px] font-medium text-white disabled:opacity-50"
      >
        {busy ? "Removing…" : "Confirm"}
      </button>
      <button
        type="button"
        onClick={() => setArmed(false)}
        className="inline-flex h-8 items-center rounded-[8px] border border-[#E4E4E0] bg-white px-2.5 text-[12px] text-[#5C5C5C]"
      >
        Cancel
      </button>
    </span>
  );
}

export function StatStrip({
  cells,
  columns = 4,
}: {
  cells: { label: string; value: string; sub?: string }[];
  columns?: 4 | 5 | 6;
}) {
  const gridCols =
    columns === 6
      ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6"
      : columns === 5
        ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-5"
        : "grid-cols-2 sm:grid-cols-4";

  return (
    <div className={`grid gap-px overflow-hidden rounded-[10px] bg-[#E4E4E0] ring-1 ring-[#E4E4E0] ${gridCols}`}>
      {cells.map((cell) => (
        <div key={cell.label} className="flex flex-col justify-between bg-white px-4 py-3.5">
          <p className="text-[11.5px] font-medium text-[#5C5C5C]">{cell.label}</p>
          <p className="tabular mt-1 text-[20px] font-semibold tracking-tight text-[#161616]">
            {cell.value}
          </p>
          {cell.sub ? <p className="mt-0.5 text-[11.5px] text-[#6E6E6E]">{cell.sub}</p> : null}
        </div>
      ))}
    </div>
  );
}

const ORDER_STEPS = [
  { key: "pending_payment", label: "Placed" },
  { key: "paid", label: "Paid" },
  { key: "packing", label: "Packing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
] as const;

export function OrderTimeline({ status }: { status: string }) {
  if (status === "cancelled" || status === "refund_needed" || status === "refunded") {
    return (
      <div className="flex items-center justify-between rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#991B1B]">
        <span className="font-medium">
          {status === "refund_needed" ? "Order flagged for refund review" : "Order cancelled"}
        </span>
        <StatusPill status={status} />
      </div>
    );
  }

  const normalized = status === "pending" ? "pending_payment" : status;
  const activeIdx = Math.max(
    0,
    ORDER_STEPS.findIndex((s) => s.key === normalized),
  );

  return (
    <div className="grid grid-cols-5 gap-2">
      {ORDER_STEPS.map((step, idx) => {
        const done = idx <= activeIdx;
        const current = idx === activeIdx;
        return (
          <div key={step.key} className="space-y-1.5">
            <div
              className={`h-1.5 rounded-full transition-colors ${
                current ? "bg-[#C2410C]" : done ? "bg-[#161616]" : "bg-[#E4E4E0]"
              }`}
            />
            <p
              className={`text-[11.5px] font-medium ${
                current ? "text-[#161616]" : done ? "text-[#5C5C5C]" : "text-[#6E6E6E]"
              }`}
            >
              {step.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}
