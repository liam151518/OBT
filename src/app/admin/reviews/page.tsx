import { fetchMutation, fetchQuery } from "convex/nextjs";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ReviewsPage() {
  await requireStaff();
  const reviews = await fetchQuery(api.desk.listReviews, { secret: process.env.CONVEX_SERVER_SECRET ?? "" });
  async function setStatus(id: Id<"reviews">, status: "published" | "rejected") {
    "use server";
    await fetchMutation(api.desk.setReviewStatus, { secret: process.env.CONVEX_SERVER_SECRET ?? "", reviewId: id, status });
    revalidatePath("/admin/reviews");
  }
  return (
    <main>
      <h1 className="text-2xl font-semibold">Reviews</h1>
      <ul className="mt-4 space-y-3">
        {reviews.map((review) => (
          <li key={review._id} className="rounded-[10px] bg-white p-4 ring-1 ring-[#E4E4E0]">
            <p>{review.title} · {review.rating}/5 · {review.status}</p>
            <p className="text-sm text-[#5C5C5C]">{review.body}</p>
            <form action={setStatus.bind(null, review._id, "published")} className="mt-2 inline"><button className="text-sm">Publish</button></form>
            <form action={setStatus.bind(null, review._id, "rejected")} className="ml-3 inline"><button className="text-sm">Reject</button></form>
          </li>
        ))}
      </ul>
    </main>
  );
}
