import { fetchMutation, fetchQuery } from "convex/nextjs";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AffiliatesPage() {
  await requireStaff();
  const affiliates = await fetchQuery(api.desk.listAffiliates, { secret: process.env.CONVEX_SERVER_SECRET ?? "" });
  async function add(formData: FormData) {
    "use server";
    await fetchMutation(api.desk.saveAffiliate, {
      secret: process.env.CONVEX_SERVER_SECRET ?? "",
      name: String(formData.get("name")),
      email: String(formData.get("email")),
      code: String(formData.get("code")),
      discountPercent: Number(formData.get("discount")),
      commissionPercent: Number(formData.get("commission")),
    });
    revalidatePath("/admin/affiliates");
  }
  return (
    <main>
      <h1 className="text-2xl font-semibold">Affiliates</h1>
      <ul className="mt-4 space-y-3">
        {affiliates.map((affiliate) => (
          <li key={affiliate._id} className="rounded-[10px] bg-white p-4 ring-1 ring-[#E4E4E0]">
            <p>{affiliate.name} · {affiliate.code}</p>
            <p className="text-sm tabular-nums">{affiliate.discountPercent}% off · {affiliate.commissionPercent}% commission · {affiliate.status}</p>
            <p className="text-sm">{affiliate.bankDetailsOnFile ? "Bank details on file" : "No bank details"}</p>
          </li>
        ))}
      </ul>
      <form action={add} className="mt-6 grid max-w-md gap-2">
        <h2 className="font-semibold">Add an affiliate</h2>
        <input name="name" required className="h-11 rounded-lg border px-3" placeholder="Name" />
        <input name="email" type="email" required className="h-11 rounded-lg border px-3" placeholder="Email" />
        <input name="code" required className="h-11 rounded-lg border px-3" placeholder="Code" />
        <input name="discount" type="number" required className="h-11 rounded-lg border px-3" placeholder="Discount %" />
        <input name="commission" type="number" required className="h-11 rounded-lg border px-3" placeholder="Commission %" />
        <button className="w-fit rounded-lg bg-[#161616] px-4 py-2 text-white">Save</button>
      </form>
    </main>
  );
}
