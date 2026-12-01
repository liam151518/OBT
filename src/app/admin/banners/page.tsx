import { fetchMutation, fetchQuery } from "convex/nextjs";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function BannersPage() {
  await requireStaff();
  const banners = await fetchQuery(api.desk.listBanners, {});
  async function add(formData: FormData) {
    "use server";
    const now = Date.now();
    await fetchMutation(api.desk.saveBanner, {
      secret: process.env.CONVEX_SERVER_SECRET ?? "",
      label: String(formData.get("label")),
      headline: String(formData.get("headline")),
      body: String(formData.get("body")),
      linkText: "Shop",
      href: "/shop",
      theme: "dark",
      startsAt: now,
      endsAt: now + 10 * 24 * 60 * 60 * 1000,
      enabled: true,
    });
    revalidatePath("/admin/banners");
    revalidatePath("/");
  }
  return (
    <main>
      <h1 className="font-serif text-4xl tracking-tight">Banners</h1>
      <ul className="mt-4 space-y-2">
        {banners.map((banner) => (
          <li key={banner._id}>{banner.headline} · {banner.live ? "On now" : "Off"}</li>
        ))}
      </ul>
      <form action={add} className="mt-6 grid max-w-md gap-2">
        <input name="label" placeholder="Label" className="h-12 rounded-full border border-black/10 px-4" />
        <input name="headline" required placeholder="Headline" className="h-12 rounded-full border border-black/10 px-4" />
        <input name="body" placeholder="Body" className="h-12 rounded-full border border-black/10 px-4" />
        <button className="w-fit rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">Create</button>
      </form>
    </main>
  );
}
