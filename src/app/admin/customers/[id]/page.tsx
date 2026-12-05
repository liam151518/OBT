import { fetchMutation, fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BackLink, LoyaltyBadge, StatStrip, StatusPill } from "@/components/desk/ui/primitives";
import { formatCents, formatShortDate } from "@/lib/format";
import { staffClient } from "@/lib/session";
import { PartnerLinkButton } from "../partner-link-modal";

export const dynamic = "force-dynamic";

const RECOGNISED = new Set(["paid", "packing", "shipped", "delivered"]);

export default async function CustomerDetail({ params }: { params: Promise<{ id: string }> }) {
  const secret = await staffClient();
  const { id } = await params;
  const data = await fetchQuery(api.desk.getCustomer, {
    secret,
    customerId: id as Id<"customers">,
  });

  if (!data) {
    return (
      <main className="space-y-4">
        <BackLink href="/admin/customers" label="Customers" />
        <p className="text-sm text-[#5C5C5C]">Customer not found.</p>
      </main>
    );
  }

  async function askForReview(orderId: Id<"orders">, productSlug: string, productName: string) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.requestReview, {
      secret: s,
      orderId,
      productSlug,
      productName,
    });
    revalidatePath(`/admin/customers/${id}`);
  }

  async function linkPartner(formData: FormData) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.linkCustomerToAffiliate, {
      secret: s,
      customerId: String(formData.get("customerId")) as Id<"customers">,
      code: String(formData.get("code") ?? ""),
      discountPercent: Number(formData.get("discountPercent") ?? 10),
      commissionPercent: Number(formData.get("commissionPercent") ?? 10),
    });
    revalidatePath(`/admin/customers/${id}`);
    revalidatePath("/admin/customers");
    revalidatePath("/admin/affiliates");
  }

  async function unlinkPartner(affiliateId: string) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.unlinkCustomerFromAffiliate, {
      secret: s,
      affiliateId: affiliateId as Id<"affiliates">,
    });
    revalidatePath(`/admin/customers/${id}`);
    revalidatePath("/admin/customers");
    revalidatePath("/admin/affiliates");
  }

  const { customer, orders, tickets, totalItems, affiliate } = data;
  const paid = orders.filter((o) => RECOGNISED.has(o.status));
  const spend = paid.reduce((sum, o) => sum + o.totalCents, 0);
  const lastPaidAt =
    paid.map((o) => o.paidAt ?? o.createdAt).sort((a, b) => b - a)[0] ?? null;

  const initials =
    customer.name
      .split(/\s+/)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "OB";

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <BackLink href="/admin/customers" label="Customers" />
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-[#161616] text-sm font-semibold text-white">
              {initials}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-serif text-[28px] leading-tight tracking-tight text-[#161616]">
                  {customer.name}
                </h1>
                <LoyaltyBadge paidOrders={paid.length} lastPaidAt={lastPaidAt} />
                {customer.newsletterOptIn ? (
                  <StatusPill status="active" label="Newsletter" tone="info" />
                ) : null}
              </div>
              <p className="text-[12.5px] text-[#5C5C5C]">
                {customer.email}
                {customer.phone ? ` · ${customer.phone}` : ""}
              </p>
            </div>
          </div>
        </div>

        <a
          href={`mailto:${customer.email}`}
          className="inline-flex h-9 items-center rounded-[8px] border border-[#E4E4E0] bg-white px-3.5 text-[13px] font-medium text-[#161616] hover:bg-[#F4F4F1]"
        >
          Email buyer
        </a>
      </div>

      <StatStrip
        columns={4}
        cells={[
          { label: "Lifetime spend", value: formatCents(spend) },
          { label: "Paid orders", value: String(paid.length) },
          {
            label: "Average order",
            value: formatCents(paid.length ? Math.round(spend / paid.length) : 0),
          },
          { label: "Items", value: String(totalItems) },
        ]}
      />

      <div className="grid items-start gap-4 xl:grid-cols-12">
        {/* Order History + Ask for review per delivered item */}
        <Card className="xl:col-span-8">
          <CardHeader>
            <CardTitle>Order history</CardTitle>
            <span className="tabular text-[12px] text-[#5C5C5C]">{orders.length} total</span>
          </CardHeader>
          <CardContent>
            {orders.length === 0 ? (
              <p className="py-6 text-[13px] text-[#6E6E6E]">0 orders placed yet.</p>
            ) : (
              <div className="divide-y divide-[#E4E4E0]">
                {orders.map((order) => (
                  <div key={order._id} className="space-y-2.5 py-3.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Link
                          href={`/admin/orders/${order._id}`}
                          className="font-semibold text-[13.5px] text-[#161616] underline"
                        >
                          {order.reference ?? order._id}
                        </Link>
                        <StatusPill status={order.status} />
                        <span className="tabular text-[12px] text-[#6E6E6E]">
                          {formatShortDate(order.createdAt)}
                        </span>
                      </div>
                      <span className="tabular text-[13.5px] font-semibold text-[#161616]">
                        {formatCents(order.totalCents)}
                      </span>
                    </div>

                    <div className="space-y-1.5 pl-1">
                      {order.lines.map((line) => {
                        const alreadyRequested = order.requestedSlugs.includes(line.productSlug);
                        const alreadyReviewed = order.reviewedSlugs.includes(line.productSlug);
                        return (
                          <div
                            key={line._id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] bg-[#FAFAF8] px-3 py-1.5 text-[12.5px]"
                          >
                            <span className="text-[#5C5C5C]">
                              <strong className="font-medium text-[#161616]">{line.productName}</strong> ·{" "}
                              {line.colorName} · {line.size} × {line.quantity}
                            </span>

                            {order.status === "delivered" ? (
                              alreadyReviewed ? (
                                <span className="text-[11.5px] font-medium text-[#166534]">
                                  Reviewed
                                </span>
                              ) : alreadyRequested ? (
                                <span className="text-[11.5px] text-[#6E6E6E]">
                                  Review requested
                                </span>
                              ) : (
                                <form
                                  action={askForReview.bind(
                                    null,
                                    order._id,
                                    line.productSlug,
                                    line.productName,
                                  )}
                                >
                                  <button
                                    type="submit"
                                    className="rounded-[6px] border border-[#E4E4E0] bg-white px-2 py-0.5 text-[11.5px] font-medium text-[#161616] hover:bg-[#F4F4F1]"
                                  >
                                    Ask for review
                                  </button>
                                </form>
                              )
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Support threads + Saved address */}
        <div className="space-y-4 xl:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Support threads</CardTitle>
              <span className="tabular text-[12px] text-[#5C5C5C]">{tickets.length}</span>
            </CardHeader>
            <CardContent>
              {tickets.length === 0 ? (
                <p className="py-4 text-[13px] text-[#6E6E6E]">0 support threads.</p>
              ) : (
                <div className="divide-y divide-[#E4E4E0]">
                  {tickets.map((t) => (
                    <Link
                      key={t._id}
                      href={`/admin/support/${t._id}`}
                      className="flex items-center justify-between gap-2 py-2.5 text-[13px] hover:underline"
                    >
                      <span className="truncate font-medium text-[#161616]">{t.subject}</span>
                      <StatusPill status={t.status} />
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Saved address</CardTitle>
            </CardHeader>
            <CardContent className="text-[13px] text-[#5C5C5C]">
              {customer.address?.line ? (
                <>
                  <p className="text-[#161616]">{customer.address.line}</p>
                  <p>
                    {customer.address.city}, {customer.address.province} {customer.address.postalCode}
                  </p>
                </>
              ) : (
                <p className="text-[#6E6E6E]">No saved address yet.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Partner</CardTitle>
              {affiliate ? <StatusPill status={affiliate.status} /> : null}
            </CardHeader>
            <CardContent className="space-y-3 text-[13px]">
              {affiliate ? (
                <p className="text-[#5C5C5C]">
                  <span className="font-mono font-semibold text-[#161616]">{affiliate.code}</span> ·{" "}
                  {affiliate.discountPercent}% buyer discount · {affiliate.commissionPercent}%
                  commission
                </p>
              ) : (
                <p className="text-[#6E6E6E]">
                  Not a partner. Open this only when you want to give {customer.name} a partner code.
                </p>
              )}
              <PartnerLinkButton
                customer={{
                  customerId: String(customer._id),
                  name: customer.name,
                  email: customer.email,
                  affiliate: affiliate
                    ? {
                        _id: String(affiliate._id),
                        code: affiliate.code,
                        status: affiliate.status,
                        discountPercent: affiliate.discountPercent,
                        commissionPercent: affiliate.commissionPercent,
                      }
                    : null,
                }}
                onLink={linkPartner}
                onUnlink={unlinkPartner}
                triggerLabel={affiliate ? "Edit partner code" : "Make a partner"}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
