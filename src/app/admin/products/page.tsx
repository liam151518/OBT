import { fetchMutation, fetchQuery } from "convex/nextjs";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { formatMajor } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ProductsDeskPage() {
  await requireStaff();
  const products = await fetchQuery(api.catalog.listForDesk, { secret: process.env.CONVEX_SERVER_SECRET ?? "" });
  async function save(formData: FormData) {
    "use server";
    await fetchMutation(api.catalog.upsertProduct, {
      secret: process.env.CONVEX_SERVER_SECRET ?? "",
      id: String(formData.get("id")) as Id<"products">,
      slug: String(formData.get("slug")),
      name: String(formData.get("name")),
      summary: String(formData.get("summary") ?? ""),
      description: String(formData.get("description") ?? ""),
      material: String(formData.get("material") ?? ""),
      fit: String(formData.get("fit") ?? ""),
      price: Number(formData.get("price")),
      cost: Number(formData.get("cost")),
      status: String(formData.get("status")) as "live" | "draft" | "archived",
      onSale: formData.get("onSale") === "on",
      salePrice: formData.get("salePrice") ? Number(formData.get("salePrice")) : undefined,
      packEligible: formData.get("packEligible") === "on",
    });
    revalidatePath("/admin/products");
    revalidatePath("/shop");
  }
  async function postBroadcast(formData: FormData) {
    "use server";
    await fetchMutation(api.desk.saveBroadcast, {
      secret: process.env.CONVEX_SERVER_SECRET ?? "",
      title: String(formData.get("title")),
      body: String(formData.get("body")),
      code: String(formData.get("code") || "") || undefined,
      discountPercent: formData.get("discount") ? Number(formData.get("discount")) : undefined,
      days: 10,
    });
    revalidatePath("/admin/products");
    revalidatePath("/account");
  }
  return (
    <main className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <ul>
        {products.map((product) => (
          <li key={product._id} className="border-b py-2 text-sm">
            {product.name}<br />
            <span className="tabular-nums">{formatMajor(product.price ?? 0)} · {product.status ?? "live"}</span>
          </li>
        ))}
      </ul>
      <div className="space-y-6">
        {products.map((product) => (
          <form key={product._id} action={save} className="grid gap-2 rounded-3xl bg-white p-5 ring-1 ring-black/10">
            <input type="hidden" name="id" value={product._id} />
            <input name="name" defaultValue={product.name} className="h-12 rounded-full border border-black/10 px-4" />
            <input name="slug" defaultValue={product.slug} className="h-12 rounded-full border border-black/10 px-4" />
            <input name="summary" defaultValue={product.summary ?? ""} className="h-12 rounded-full border border-black/10 px-4" />
            <textarea name="description" defaultValue={product.description ?? ""} className="min-h-24 rounded-2xl border border-black/10 p-4" />
            <input name="material" defaultValue={product.material ?? ""} placeholder="Material" className="h-12 rounded-full border border-black/10 px-4" />
            <input name="fit" defaultValue={product.fit ?? ""} placeholder="Fit" className="h-12 rounded-full border border-black/10 px-4" />
            <input name="price" type="number" defaultValue={product.price ?? 0} className="h-12 rounded-full border border-black/10 px-4" />
            <input name="cost" type="number" defaultValue={product.cost ?? 0} className="h-12 rounded-full border border-black/10 px-4" />
            <select name="status" defaultValue={product.status ?? "live"} className="h-12 rounded-full border border-black/10 px-4">
              <option value="live">Live</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
            <label className="text-sm"><input type="checkbox" name="onSale" /> On sale</label>
            <input name="salePrice" type="number" placeholder="Sale price" className="h-12 rounded-full border border-black/10 px-4" />
            <label className="text-sm"><input type="checkbox" name="packEligible" defaultChecked={product.packEligible} /> Pack eligible</label>
            <button className="w-fit rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">Save shelf price</button>
          </form>
        ))}
        <form action={postBroadcast} className="grid gap-2 rounded-3xl bg-white p-5 ring-1 ring-black/10">
          <h2 className="font-semibold">Broadcast</h2>
          <input name="title" required placeholder="Title" className="h-12 rounded-full border border-black/10 px-4" />
          <textarea name="body" required placeholder="Note" className="min-h-24 rounded-2xl border border-black/10 p-4" />
          <input name="code" placeholder="Code" className="h-12 rounded-full border border-black/10 px-4" />
          <input name="discount" type="number" placeholder="Percent" className="h-12 rounded-full border border-black/10 px-4" />
          <button className="w-fit rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">Post for 10 days</button>
        </form>
      </div>
    </main>
  );
}
