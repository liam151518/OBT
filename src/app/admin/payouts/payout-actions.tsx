"use client";

import { useState } from "react";

export function PayoutDecisionControls({
  payoutId,
  method,
  bankDetailsOnFile,
  onApproveCredit,
  onGetUploadUrl,
  onApproveBank,
  onReject,
}: {
  payoutId: string;
  method: "store_credit" | "bank";
  bankDetailsOnFile: boolean;
  onApproveCredit: (payoutId: string) => Promise<void>;
  onGetUploadUrl: () => Promise<string>;
  onApproveBank: (payoutId: string, storageId?: string) => Promise<void>;
  onReject: (payoutId: string, reason: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");

  async function handleBankComplete() {
    setBusy(true);
    setError("");
    try {
      let storageId: string | undefined;
      if (file) {
        const uploadUrl = await onGetUploadUrl();
        const res = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": file.type || "application/octet-stream" },
          body: file,
        });
        if (!res.ok) throw new Error("Proof upload failed");
        const json = (await res.json()) as { storageId?: string };
        storageId = json.storageId;
      }
      await onApproveBank(payoutId, storageId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not complete payout");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2.5 pt-2">
      {error ? <p className="text-[12px] text-[#991B1B]">{error}</p> : null}

      <div className="flex flex-wrap items-center gap-2">
        {method === "store_credit" ? (
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onApproveCredit(payoutId);
              } finally {
                setBusy(false);
              }
            }}
            className="inline-flex h-8 items-center rounded-[8px] bg-[#C2410C] px-3 text-[12px] font-medium text-white hover:bg-[#A33509] disabled:opacity-50"
          >
            {busy ? "Crediting…" : "Approve (+10% credit bonus)"}
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex h-8 cursor-pointer items-center rounded-[8px] border border-[#E4E4E0] bg-white px-2.5 text-[12px] text-[#5C5C5C] hover:bg-[#F4F4F1]">
              <span>{file ? file.name.slice(0, 22) : "Attach proof of payment"}</span>
              <input
                type="file"
                accept="image/*,application/pdf"
                className="sr-only"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
            <button
              type="button"
              disabled={busy || !bankDetailsOnFile}
              onClick={handleBankComplete}
              className="inline-flex h-8 items-center rounded-[8px] bg-[#161616] px-3 text-[12px] font-medium text-white hover:bg-black disabled:opacity-45"
            >
              {busy ? "Completing…" : "Complete bank payout"}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setRejecting((r) => !r)}
          className="inline-flex h-8 items-center rounded-[8px] border border-[#E4E4E0] bg-white px-2.5 text-[12px] text-[#991B1B] hover:bg-[#FEF2F2]"
        >
          Reject
        </button>
      </div>

      {rejecting ? (
        <div className="flex items-center gap-2">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for declining…"
            className="h-8 flex-1 rounded-[8px] border border-[#E4E4E0] bg-white px-2.5 text-[12px] outline-none"
          />
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onReject(payoutId, reason);
              } finally {
                setBusy(false);
                setRejecting(false);
              }
            }}
            className="inline-flex h-8 items-center rounded-[8px] bg-[#991B1B] px-3 text-[12px] font-medium text-white"
          >
            Confirm reject
          </button>
        </div>
      ) : null}
    </div>
  );
}
