import { fetchMutation, fetchQuery } from "convex/nextjs";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { StatStrip, StatusPill } from "@/components/desk/ui/primitives";
import { formatCents, formatDateTime } from "@/lib/format";
import { staffClient } from "@/lib/session";
import { PayoutDecisionControls } from "./payout-actions";

export const dynamic = "force-dynamic";

export default async function PayoutsPage() {
  const secret = await staffClient();
  const data = await fetchQuery(api.desk.listPayouts, { secret });

  async function approveStoreCredit(payoutId: string) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.decidePayout, {
      secret: s,
      payoutId: payoutId as Id<"payouts">,
      decision: "approve",
    });
    revalidatePath("/admin/payouts");
    revalidatePath("/admin/affiliates");
    revalidatePath("/admin");
  }

  async function getUploadUrl() {
    "use server";
    const s = await staffClient();
    return await fetchMutation(api.desk.generateProofUploadUrl, { secret: s });
  }

  async function approveBank(payoutId: string, storageId?: string) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.decidePayout, {
      secret: s,
      payoutId: payoutId as Id<"payouts">,
      decision: "approve",
      proofStorageId: storageId ? (storageId as Id<"_storage">) : undefined,
    });
    revalidatePath("/admin/payouts");
    revalidatePath("/admin/affiliates");
    revalidatePath("/admin");
  }

  async function rejectPayout(payoutId: string, reason: string) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.decidePayout, {
      secret: s,
      payoutId: payoutId as Id<"payouts">,
      decision: "reject",
      reason,
    });
    revalidatePath("/admin/payouts");
    revalidatePath("/admin");
  }

  return (
    <main className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[32px] leading-tight tracking-tight text-[#161616]">
          Payouts
        </h1>
        <span className="tabular text-[12.5px] text-[#5C5C5C]">
          {data.stats.requestedCount} open {data.stats.requestedCount === 1 ? "request" : "requests"}
        </span>
      </header>

      <StatStrip
        columns={4}
        cells={[
          {
            label: "Requested",
            value: formatCents(data.stats.requestedCents),
            sub: `${data.stats.requestedCount} pending`,
          },
          { label: "Paid out", value: formatCents(data.stats.paidOutCents) },
          {
            label: "Credit bonus",
            value: formatCents(data.stats.creditBonusCents),
            sub: "+10% on store credit",
          },
          { label: "Discount given", value: formatCents(data.stats.discountGivenCents) },
        ]}
      />

      {data.rows.length === 0 ? (
        <Card>
          <CardContent>
            <p className="py-8 text-center text-[13px] text-[#6E6E6E]">
              0 payout requests submitted yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {data.rows.map((row) => {
            const creditWithBonus = Math.round(row.amountCents * 1.1);
            return (
              <Card key={row._id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <CardTitle>{row.affiliateName}</CardTitle>
                    {row.affiliateCode ? (
                      <span className="rounded-[6px] bg-[#F4F4F1] px-2 py-0.5 font-mono text-[11.5px] font-medium text-[#161616]">
                        {row.affiliateCode}
                      </span>
                    ) : null}
                    <StatusPill status={row.status} />
                  </div>
                  <span className="tabular text-[16px] font-semibold text-[#161616]">
                    {formatCents(row.amountCents)}
                  </span>
                </CardHeader>
                <CardContent className="space-y-2 text-[13px]">
                  <p className="text-[#5C5C5C]">
                    Method:{" "}
                    <strong className="font-medium text-[#161616]">
                      {row.method === "store_credit"
                        ? `Store credit (${formatCents(creditWithBonus)} incl. +10% bonus)`
                        : "Bank transfer"}
                    </strong>{" "}
                    · {row.affiliateEmail}
                  </p>
                  {row.reason ? (
                    <p className="text-[12.5px] text-[#991B1B]">Reason: {row.reason}</p>
                  ) : null}
                  {row.proofUrl ? (
                    <a
                      href={row.proofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-[12.5px] font-medium text-[#161616] underline"
                    >
                      View proof of payment ↗
                    </a>
                  ) : null}

                  {row.status === "requested" ? (
                    <PayoutDecisionControls
                      payoutId={String(row._id)}
                      method={row.method}
                      bankDetailsOnFile={row.bankDetailsOnFile}
                      onApproveCredit={approveStoreCredit}
                      onGetUploadUrl={getUploadUrl}
                      onApproveBank={approveBank}
                      onReject={rejectPayout}
                    />
                  ) : null}
                </CardContent>
                <CardFooter>
                  <span className="tabular">Requested {formatDateTime(row.createdAt)}</span>
                  <span>
                    {row.bankDetailsOnFile ? "Bank details on file" : "No bank details on file"}
                  </span>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
