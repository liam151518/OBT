import { currentUser } from "@clerk/nextjs/server";
import { createHash } from "node:crypto";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { headers } from "next/headers";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { api } from "../../../convex/_generated/api";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { StatStrip, StatusPill } from "@/components/desk/ui/primitives";
import { formatCents, formatDateTime } from "@/lib/format";
import { PartnerCodeChip, PartnerLedgerList, PartnerPayoutSection } from "./portal-client";

export const dynamic = "force-dynamic";

const AGREEMENT_VERSION = "v1.0";
const AGREEMENT_TEXT =
  "One Body Temple Partner Terms v1.0: Partner codes apply only to authentic community referrals, never coupon-aggregator scraping or paid search bidding on One Body Temple brand terms. Commission accrues on recognised paid orders only (excluding cancelled or refunded orders) and may be redeemed as +10% OBT store credit or South African EFT payout.";

const AGREEMENT_HASH = createHash("sha256").update(AGREEMENT_TEXT).digest("hex");

export default async function AffiliatePortal() {
  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress?.toLowerCase() ?? "";

  if (!user || !email) {
    return (
      <main className="mx-auto max-w-lg py-12">
        <Card>
          <CardHeader>
            <CardTitle>Partner sign-in required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-[13px] text-[#5C5C5C]">
            <p>Sign in with your registered partner email address to view your code, sign your agreement, and request payouts.</p>
            <Link
              href="/sign-in?redirect_url=/affiliate"
              className="inline-flex h-10 w-fit items-center rounded-[8px] bg-[#161616] px-5 font-medium text-white"
            >
              Sign in to Partner Portal
            </Link>
          </CardContent>
        </Card>
      </main>
    );
  }

  const data = await fetchQuery(api.desk.partnerByEmail, { email });

  if (!data) {
    return (
      <main className="mx-auto max-w-lg py-12">
        <Card>
          <CardHeader>
            <CardTitle>No partner profile matched</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-[13px] text-[#5C5C5C]">
            <p>
              Signed in as <strong className="text-[#161616]">{email}</strong>. No active affiliate code is linked to this email yet.
            </p>
            <p>Reach out to hello@obtapparel.com if your partner code was registered under a different email.</p>
          </CardContent>
        </Card>
      </main>
    );
  }

  async function signAgreement(formData: FormData) {
    "use server";
    const u = await currentUser();
    const em = u?.primaryEmailAddress?.emailAddress?.toLowerCase() ?? "";
    if (!em) return;
    const hdrs = await headers();
    const ip =
      hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      hdrs.get("x-real-ip") ||
      "0.0.0.0";
    await fetchMutation(api.desk.signAffiliateAgreement, {
      email: em,
      signedName: String(formData.get("signedName") ?? ""),
      documentHash: AGREEMENT_HASH,
      version: AGREEMENT_VERSION,
      ip,
    });
    revalidatePath("/affiliate");
  }

  async function saveBank(formData: FormData) {
    "use server";
    const u = await currentUser();
    const em = u?.primaryEmailAddress?.emailAddress?.toLowerCase() ?? "";
    if (!em) return;
    await fetchMutation(api.desk.saveAffiliateBankDetails, {
      email: em,
      accountName: String(formData.get("accountName") ?? ""),
      bankName: String(formData.get("bankName") ?? ""),
      accountNumber: String(formData.get("accountNumber") ?? ""),
      branchCode: String(formData.get("branchCode") ?? ""),
    });
    revalidatePath("/affiliate");
  }

  async function requestPayout(amountRands: number, method: "store_credit" | "bank") {
    "use server";
    const u = await currentUser();
    const em = u?.primaryEmailAddress?.emailAddress?.toLowerCase() ?? "";
    if (!em) throw new Error("Not signed in");
    await fetchMutation(api.desk.requestAffiliatePayout, {
      email: em,
      amountCents: Math.round(amountRands * 100),
      method,
    });
    revalidatePath("/affiliate");
  }

  const { affiliate, agreement, bankSummary } = data;

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-[30px] leading-tight tracking-tight text-[#161616]">
              {affiliate.name}
            </h1>
            <StatusPill status={affiliate.status} />
          </div>
          <p className="mt-0.5 text-[13px] text-[#5C5C5C]">
            {affiliate.discountPercent}% buyer discount · {affiliate.commissionPercent}% partner commission
          </p>
        </div>

        <PartnerCodeChip code={affiliate.code} />
      </div>

      <StatStrip
        columns={4}
        cells={[
          { label: "Partner code", value: affiliate.code, sub: `${affiliate.discountPercent}% off` },
          { label: "Paid orders", value: String(data.paidOrders), sub: `${data.waitingOrders} awaiting` },
          { label: "Attributed revenue", value: formatCents(data.attributedRevenueCents) },
          { label: "Available balance", value: formatCents(data.availableToRequestCents) },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {/* Immutable Partner Agreement */}
        <Card>
          <CardHeader>
            <CardTitle>Partner agreement ({AGREEMENT_VERSION})</CardTitle>
            <StatusPill
              status={agreement ? "active" : "pending"}
              label={agreement ? "Signed" : "Signature required"}
            />
          </CardHeader>
          <CardContent className="space-y-3 text-[13px]">
            <p className="rounded-[8px] border border-[#E4E4E0] bg-[#FAFAF8] p-3 leading-6 text-[#5C5C5C]">
              {AGREEMENT_TEXT}
            </p>
            <p className="break-all font-mono text-[10.5px] text-[#6E6E6E]">
              SHA-256: {AGREEMENT_HASH}
            </p>

            {agreement ? (
              <div className="rounded-[8px] border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-[12.5px] text-[#166534]">
                Signed by <strong>{agreement.signedName}</strong> on{" "}
                {formatDateTime(agreement.signedAt)} ({agreement.version})
              </div>
            ) : (
              <form action={signAgreement} className="flex flex-wrap gap-2 pt-1">
                <input
                  name="signedName"
                  required
                  placeholder="Type your full legal name"
                  className="h-9 flex-1 rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C]"
                />
                <button
                  type="submit"
                  className="h-9 rounded-[8px] bg-[#161616] px-4 font-medium text-white hover:bg-black"
                >
                  Sign agreement
                </button>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Isolated Bank Details Vault */}
        <Card>
          <CardHeader>
            <CardTitle>Isolated bank vault</CardTitle>
            <span className="text-[11.5px] text-[#5C5C5C]">
              {bankSummary ? bankSummary.maskedAccount : "Not on file"}
            </span>
          </CardHeader>
          <CardContent>
            <form action={saveBank} className="grid gap-2.5 text-[13px] sm:grid-cols-2">
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Account holder</span>
                <input
                  name="accountName"
                  required
                  defaultValue={bankSummary?.accountName ?? affiliate.name}
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Bank name</span>
                <input
                  name="bankName"
                  required
                  defaultValue={bankSummary?.bankName ?? ""}
                  placeholder="FNB, Capitec, Standard Bank…"
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Branch code</span>
                <input
                  name="branchCode"
                  required
                  defaultValue={bankSummary?.branchCode ?? ""}
                  placeholder="250655"
                  className="tabular h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C]"
                />
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-[12px] font-medium text-[#5C5C5C]">
                  Account number {bankSummary ? `(currently ${bankSummary.maskedAccount})` : ""}
                </span>
                <input
                  name="accountNumber"
                  required
                  placeholder="Enter full account number to save"
                  className="tabular h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C]"
                />
              </label>
              <div className="sm:col-span-2 pt-1">
                <button
                  type="submit"
                  className="h-9 rounded-[8px] bg-[#161616] px-4 font-medium text-white hover:bg-black"
                >
                  Save bank details
                </button>
              </div>
            </form>
          </CardContent>
          <CardFooter>
            <span>Raw account digits are hidden from the staff desk</span>
          </CardFooter>
        </Card>
      </div>

      <PartnerPayoutSection
        availableCents={data.availableToRequestCents}
        agreementSigned={Boolean(agreement)}
        hasBank={Boolean(bankSummary)}
        onRequest={requestPayout}
      />

      <PartnerLedgerList
        payouts={data.payouts as unknown as Parameters<typeof PartnerLedgerList>[0]["payouts"]}
        ledger={data.ledger as unknown as Parameters<typeof PartnerLedgerList>[0]["ledger"]}
      />
    </main>
  );
}
