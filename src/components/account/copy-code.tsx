"use client";

import { useState } from "react";

export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(code);
        setCopied(true);
      }}
      className="mt-3 rounded-full bg-white px-4 py-2 text-sm tabular-nums"
    >
      {copied ? "Copied" : code}
    </button>
  );
}
