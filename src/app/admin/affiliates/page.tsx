import { fetchMutation, fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyButton, DeskNumber, StatusPill } from "@/components/desk/ui/primitives";
import { formatCents } from "@/lib/format";
import { staffClient } from "@/lib/session";
import { AffiliateCardActions } from "./affiliate-card-actions";

export const dynamic = "force-dynamic";

export default async function AffiliatesPage() {
  const secret = await staffClient();
  const affiliates = await fetchQuery(api.desk.listAffiliates, { secret });

  async function addAffiliate(formData: FormData) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.saveAffiliate, {
      secret: s,
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      code: String(formData.get("code") ?? ""),
      discountPercent: Number(formData.get("discountPercent") ?? 10),
      commissionPercent: Number(formData.get("commissionPercent") ?? 10),
      notes: String(formData.get("notes") ?? "") || undefined,
    });
    revalidatePath("/admin/affiliates");
  }

  async function toggleStatus(id: string, next: "active" | "paused") {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.setAffiliateStatus, {
      secret: s,
      id: id as Id<"affiliates">,
      status: next,
    });
    revalidatePath("/admin/affiliates");
  }

  async function removeAffiliate(id: string) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.deleteAffiliate, {
      secret: s,
      id: id as Id<"affiliates">,
    });
    revalidatePath("/admin/affiliates");
  }

  return (
    <main className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[32px] leading-tight tracking-tight text-[#161616]">
          Affiliates
        </h1>
        <span className="tabular text-[12.5px] text-[#5C5C5C]">
          {affiliates.length} {affiliates.length === 1 ? "partner" : "partners"}
        </span>
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-8">
          {affiliates.length === 0 ? (
            <Card>
              <CardContent>
                <p className="py-6 text-center text-[13px] text-[#6E6E6E]">
                  0 partner codes configured yet.
                </p>
              </CardContent>
            </Card>
          ) : (
            affiliates.map((aff) => (
              <Card key={aff._id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/admin/affiliates/${aff._id}`}
                      className="text-[14px] font-semibold leading-5 tracking-[-0.01em] text-[#161616] underline-offset-4 hover:underline"
                    >
                      {aff.name}
                    </Link>
                    <span className="rounded-[6px] bg-[#F4F4F1] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#161616]">
                      {aff.code}
                    </span>
                    <CopyButton text={aff.code} label="Copy code" />
                    <StatusPill status={aff.status} />
                    {aff.openTicketCount > 0 ? (
                      <StatusPill
                        status="open"
                        label={`${aff.openTicketCount} open ${aff.openTicketCount === 1 ? "thread" : "threads"}`}
                      />
                    ) : null}
                  </div>
                  <AffiliateCardActions
                    id={String(aff._id)}
                    status={aff.status}
                    onToggle={toggleStatus}
                    onDelete={removeAffiliate}
                  />
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-[12.5px] text-[#5C5C5C]">
                    {aff.email}
                    {aff.notes ? ` · ${aff.notes}` : ""}
                  </p>
                  <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[8px] bg-[#E4E4E0] ring-1 ring-[#E4E4E0] sm:grid-cols-5">
                    <div className="bg-[#FAFAF8] px-3 py-2">
                      <p className="text-[11px] text-[#6E6E6E]">Buyer off</p>
                      <p className="tabular mt-0.5 text-[14px] font-semibold text-[#161616]">
                        {aff.discountPercent}%
                      </p>
                    </div>
                    <div className="bg-[#FAFAF8] px-3 py-2">
                      <p className="text-[11px] text-[#6E6E6E]">Commission</p>
                      <p className="tabular mt-0.5 text-[14px] font-semibold text-[#161616]">
                        {aff.commissionPercent}%
                      </p>
                    </div>
                    <div className="bg-[#FAFAF8] px-3 py-2">
                      <p className="text-[11px] text-[#6E6E6E]">Orders</p>
                      <p className="tabular mt-0.5 text-[14px] font-semibold text-[#161616]">
                        {aff.paidOrders} paid · {aff.waitingOrders} waiting
                      </p>
                    </div>
                    <div className="bg-[#FAFAF8] px-3 py-2">
                      <p className="text-[11px] text-[#6E6E6E]">Revenue</p>
                      <p className="tabular mt-0.5 text-[14px] font-semibold text-[#161616]">
                        {formatCents(aff.attributedRevenueCents)}
                      </p>
                    </div>
                    <div className="bg-[#FAFAF8] px-3 py-2">
                      <p className="text-[11px] text-[#6E6E6E]">Owed balance</p>
                      <p className="tabular mt-0.5 text-[14px] font-semibold text-[#C2410C]">
                        {formatCents(aff.commissionOwedCents)}
                      </p>
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <span>
                    {aff.agreementSigned ? "Agreement signed" : "Agreement unsigned"}
                  </span>
                  <span>
                    {aff.bankDetailsOnFile ? "Bank details on file (isolated)" : "No bank details on file"}
                  </span>
                  <Link
                    href={`/admin/affiliates/${aff._id}`}
                    className="font-medium text-[#161616] underline underline-offset-4"
                  >
                    Open partner
                  </Link>
                </CardFooter>
              </Card>
            ))
          )}
        </div>

        <Card className="xl:col-span-4">
          <CardHeader>
            <CardTitle>Add an affiliate</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={addAffiliate} className="space-y-3 text-[13px]">
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Partner name</span>
                <input
                  name="name"
                  required
                  placeholder="Full name"
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/20"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Partner email (portal sign-in)</span>
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="partner@domain.co.za"
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/20"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Checkout code</span>
                <input
                  name="code"
                  required
                  placeholder="TEMPLE10"
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 font-mono uppercase outline-none focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/20"
                />
              </label>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <span className="block text-[12px] font-medium text-[#5C5C5C]">Buyer discount</span>
                  <DeskNumber name="discountPercent" defaultValue={10} min={1} max={50} suffix="%" />
                </div>
                <div className="space-y-1">
                  <span className="block text-[12px] font-medium text-[#5C5C5C]">Commission</span>
                  <DeskNumber name="commissionPercent" defaultValue={10} min={1} max={50} suffix="%" />
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Notes (optional)</span>
                <input
                  name="notes"
                  placeholder="Run club, gym, ambassador…"
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/20"
                />
              </label>

              <button
                type="submit"
                className="mt-2 h-9 w-full rounded-[8px] bg-[#161616] text-[13px] font-medium text-white hover:bg-black"
              >
                Create partner code
              </button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
