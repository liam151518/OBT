"use client";

import { useState } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyButton, DeskNumber, Segmented, StatusPill } from "@/components/desk/ui/primitives";
import { formatCents, formatDateTime } from "@/lib/format";

export function PartnerPayoutSection({
  availableCents,
  agreementSigned,
  hasBank,
  onRequest,
}: {
  availableCents: number;
  agreementSigned: boolean;
  hasBank: boolean;
  onRequest: (amountRands: number, method: "store_credit" | "bank") => Promise<void>;
}) {
  const [method, setMethod] = useState<"store_credit" | "bank">("store_credit");
  const [amountRands, setAmountRands] = useState(Math.max(50, Math.floor(availableCents / 100)));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const bonusRands = method === "store_credit" ? Math.round(amountRands * 0.1) : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Request payout</CardTitle>
        <Segmented
          value={method}
          onChange={(v) => setMethod(v as "store_credit" | "bank")}
          options={[
            { value: "store_credit", label: "Store credit (+10% bonus)" },
            { value: "bank", label: "Bank transfer" },
          ]}
        />
      </CardHeader>
      <CardContent className="space-y-4 text-[13px]">
        <p className="text-[#5C5C5C]">
          {method === "store_credit"
            ? `Store credit converts with a +10% bonus (R${amountRands} becomes R${amountRands + bonusRands} on your shopper account).`
            : "Bank payouts settle in ZAR to your isolated bank vault once approved."}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <DeskNumber
            value={amountRands}
            onChange={setAmountRands}
            min={50}
            max={Math.max(50, Math.floor(availableCents / 100))}
            step={50}
            prefix="R"
          />

          <button
            type="button"
            disabled={
              busy ||
              !agreementSigned ||
              availableCents < 5_000 ||
              (method === "bank" && !hasBank)
            }
            onClick={async () => {
              setBusy(true);
              setError("");
              setNotice("");
              try {
                await onRequest(amountRands, method);
                setNotice("Payout request submitted.");
              } catch (e) {
                setError(e instanceof Error ? e.message : "Could not request payout");
              } finally {
                setBusy(false);
              }
            }}
            className="inline-flex h-9 items-center rounded-[8px] bg-[#C2410C] px-4 text-[13px] font-medium text-white hover:bg-[#A33509] disabled:opacity-45"
          >
            {busy ? "Submitting…" : "Submit payout request"}
          </button>
        </div>

        {!agreementSigned ? (
          <p className="text-[12px] text-[#92400E]">Sign the partner agreement first.</p>
        ) : method === "bank" && !hasBank ? (
          <p className="text-[12px] text-[#92400E]">Save your bank details below before requesting EFT.</p>
        ) : null}

        {error ? <p className="text-[12.5px] text-[#991B1B]">{error}</p> : null}
        {notice ? <p className="text-[12.5px] font-medium text-[#166534]">{notice}</p> : null}
      </CardContent>
      <CardFooter>
        <span className="tabular">Available to request: {formatCents(availableCents)}</span>
        <span>Minimum R50</span>
      </CardFooter>
    </Card>
  );
}

export function PartnerCodeChip({ code }: { code: string }) {
  return <CopyButton text={code} label={`Copy ${code}`} />;
}

export function PartnerLedgerList({
  payouts,
  ledger,
}: {
  payouts: { _id: string; amountCents: number; method: string; status: string; createdAt: number }[];
  ledger: { _id: string; amountCents: number; balanceCents: number; type: string; note?: string; createdAt: number }[];
}) {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Payout requests</CardTitle>
        </CardHeader>
        <CardContent>
          {payouts.length === 0 ? (
            <p className="py-4 text-[13px] text-[#6E6E6E]">0 payout requests.</p>
          ) : (
            <div className="divide-y divide-[#E4E4E0]">
              {payouts.map((p) => (
                <div key={p._id} className="flex items-center justify-between gap-2 py-2.5 text-[13px]">
                  <div>
                    <p className="tabular font-semibold text-[#161616]">
                      {formatCents(p.amountCents)} ·{" "}
                      <span className="font-normal text-[#5C5C5C]">
                        {p.method === "store_credit" ? "Store credit" : "Bank"}
                      </span>
                    </p>
                    <p className="tabular text-[11.5px] text-[#6E6E6E]">{formatDateTime(p.createdAt)}</p>
                  </div>
                  <StatusPill status={p.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Commission ledger</CardTitle>
        </CardHeader>
        <CardContent>
          {ledger.length === 0 ? (
            <p className="py-4 text-[13px] text-[#6E6E6E]">0 ledger entries.</p>
          ) : (
            <div className="divide-y divide-[#E4E4E0]">
              {ledger.map((entry) => (
                <div key={entry._id} className="flex items-center justify-between gap-2 py-2.5 text-[12.5px]">
                  <div>
                    <p className="font-medium text-[#161616]">{entry.note ?? entry.type}</p>
                    <p className="tabular text-[11px] text-[#6E6E6E]">{formatDateTime(entry.createdAt)}</p>
                  </div>
                  <div className="tabular text-right">
                    <p className={entry.amountCents >= 0 ? "font-semibold text-[#166534]" : "font-semibold text-[#161616]"}>
                      {entry.amountCents >= 0 ? `+${formatCents(entry.amountCents)}` : formatCents(entry.amountCents)}
                    </p>
                    <p className="text-[11px] text-[#6E6E6E]">Bal {formatCents(entry.balanceCents)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
