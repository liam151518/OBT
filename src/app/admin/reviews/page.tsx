import { fetchMutation, fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { getAllProducts } from "@/data/products";
import { Card } from "@/components/ui/card";
import { Segmented, StatusPill } from "@/components/desk/ui/primitives";
import { formatShortDate } from "@/lib/format";
import { staffClient } from "@/lib/session";

export const dynamic = "force-dynamic";

const FALLBACK_THUMBS = new Map(getAllProducts().map((p) => [p.slug, p.representative.src]));

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg
          key={n}
          viewBox="0 0 16 16"
          className={`h-3.5 w-3.5 ${n <= rating ? "fill-[#C2410C] text-[#C2410C]" : "fill-[#E4E4E0] text-[#E4E4E0]"}`}
        >
          <path d="m8 1.6 1.8 3.7 4.1.6-3 2.9.7 4.1L8 11l-3.6 1.9.7-4.1-3-2.9 4.1-.6L8 1.6Z" />
        </svg>
      ))}
    </span>
  );
}

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const secret = await staffClient();
  const statusFilter = (await searchParams).status ?? "all";
  const reviews = await fetchQuery(api.desk.listReviews, { secret });

  async function moderate(id: Id<"reviews">, status: "published" | "rejected") {
    "use server";
    const s = await staffClient();
    const res = await fetchMutation(api.desk.setReviewStatus, {
      secret: s,
      reviewId: id,
      status,
    });
    revalidatePath("/admin/reviews");
    revalidatePath("/admin");
    if (res?.productSlug) {
      revalidatePath(`/product/${res.productSlug}`);
    }
  }

  const counts = {
    all: reviews.length,
    pending: reviews.filter((r) => r.status === "pending").length,
    published: reviews.filter((r) => r.status === "published").length,
    rejected: reviews.filter((r) => r.status === "rejected").length,
  };

  const filtered = reviews.filter((r) =>
    statusFilter === "all" ? true : r.status === statusFilter,
  );

  return (
    <main className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[32px] leading-tight tracking-tight text-[#161616]">
          Reviews
        </h1>

        <Segmented
          value={statusFilter}
          options={[
            { value: "all", label: "All", count: counts.all, href: "/admin/reviews" },
            { value: "pending", label: "To read", count: counts.pending, href: "/admin/reviews?status=pending" },
            { value: "published", label: "Live", count: counts.published, href: "/admin/reviews?status=published" },
            { value: "rejected", label: "Not published", count: counts.rejected, href: "/admin/reviews?status=rejected" },
          ]}
        />
      </header>

      {filtered.length === 0 ? (
        <Card>
          <p className="px-5 py-8 text-center text-[13px] text-[#6E6E6E]">
            0 reviews in this segment.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((review) => {
            const thumb =
              review.productImage ||
              FALLBACK_THUMBS.get(review.productSlug) ||
              "/products/solid-color-t-shirt-black-1.webp";

            return (
              <Card key={review._id}>
                <div className="flex flex-wrap items-start justify-between gap-4 px-5">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <img
                      src={thumb}
                      alt={review.productName}
                      width={36}
                      height={45}
                      className="h-[45px] w-[36px] shrink-0 rounded-[5px] border border-[#E4E4E0] bg-white object-contain"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Stars rating={review.rating} />
                        <span className="font-semibold text-[14px] text-[#161616]">
                          {review.title}
                        </span>
                        <StatusPill
                          status={review.status === "pending" ? "review_pending" : review.status}
                        />
                      </div>
                      <p className="text-[12px] text-[#5C5C5C]">
                        <Link href={`/product/${review.productSlug}`} className="font-medium text-[#161616] underline">
                          {review.productName}
                        </Link>{" "}
                        · {review.customerName}
                        {review.orderReference ? ` · ${review.orderReference}` : ""} ·{" "}
                        <span className="tabular">{formatShortDate(review.createdAt)}</span>
                      </p>
                      <p className="pt-1 text-[13px] leading-6 text-[#161616]">{review.body}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {review.status !== "published" ? (
                      <form action={moderate.bind(null, review._id, "published")}>
                        <button
                          type="submit"
                          className="inline-flex h-8 items-center rounded-[8px] bg-[#161616] px-3 text-[12px] font-medium text-white hover:bg-black"
                        >
                          Publish
                        </button>
                      </form>
                    ) : null}
                    {review.status !== "rejected" ? (
                      <form action={moderate.bind(null, review._id, "rejected")}>
                        <button
                          type="submit"
                          className="inline-flex h-8 items-center rounded-[8px] border border-[#E4E4E0] bg-white px-3 text-[12px] font-medium text-[#5C5C5C] hover:bg-[#F4F4F1] hover:text-[#161616]"
                        >
                          Reject
                        </button>
                      </form>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
