"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CopyCode({
  code,
  discountPercent,
}: {
  code: string;
  discountPercent?: number;
}) {
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleApplyAndShop = () => {
    try {
      window.sessionStorage.setItem(
        "obt.promo",
        JSON.stringify({
          code,
          percent: discountPercent ?? 0,
          kind: "broadcast",
        }),
      );
    } catch {
      // ignore storage errors
    }
    router.push("/shop");
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="tabular inline-flex h-9 items-center gap-2 rounded-xl bg-white px-3.5 text-xs font-semibold tracking-wider text-ink ring-1 ring-black/15 shadow-[0_1px_0_#fff,0_1px_2px_rgba(14,14,14,0.05)] transition hover:bg-bone/60 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-ink/65" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="5" y="5" width="8.5" height="8.5" rx="1.5" />
          <path d="M3 10.5V3.5A1 1 0 0 1 4 2.5h7" strokeLinecap="round" />
        </svg>
        <span>{copied ? "Copied to clipboard" : code}</span>
      </button>

      {discountPercent ? (
        <button
          type="button"
          onClick={handleApplyAndShop}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink px-3.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-black active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <span>Apply {discountPercent}% &amp; shop</span>
          <span aria-hidden>→</span>
        </button>
      ) : null}
    </div>
  );
}
