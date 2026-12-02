import { fetchMutation, fetchQuery } from "convex/nextjs";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { SelectMenu, StatusPill } from "@/components/desk/ui/primitives";
import { formatDateTime } from "@/lib/format";
import { staffClient } from "@/lib/session";
import { BannerRowControls } from "./banner-actions";

export const dynamic = "force-dynamic";

export default async function BannersPage() {
  await staffClient();
  const banners = await fetchQuery(api.desk.listBanners, {});

  async function createBanner(formData: FormData) {
    "use server";
    const s = await staffClient();
    const now = Date.now();
    const rawStart = String(formData.get("startsAt") ?? "");
    const rawEnd = String(formData.get("endsAt") ?? "");
    const startsAt = rawStart ? new Date(rawStart).getTime() : now;
    const endsAt = rawEnd ? new Date(rawEnd).getTime() : now + 14 * 24 * 60 * 60 * 1000;

    await fetchMutation(api.desk.saveBanner, {
      secret: s,
      label: String(formData.get("label") ?? "Announcement").trim() || "Announcement",
      headline: String(formData.get("headline") ?? "").trim(),
      body: String(formData.get("body") ?? "").trim(),
      linkText: String(formData.get("linkText") ?? "Shop").trim() || "Shop",
      href: String(formData.get("href") ?? "/shop").trim() || "/shop",
      theme: (String(formData.get("theme") || "dark") as "dark" | "light" | "accent"),
      startsAt,
      endsAt,
      enabled: true,
    });
    revalidatePath("/admin/banners");
    revalidatePath("/");
    revalidatePath("/shop");
  }

  async function toggleEnabled(id: string, enabled: boolean) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.toggleBanner, {
      secret: s,
      id: id as Id<"banners">,
      enabled,
    });
    revalidatePath("/admin/banners");
    revalidatePath("/");
    revalidatePath("/shop");
  }

  async function removeBanner(id: string) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.deleteBanner, {
      secret: s,
      id: id as Id<"banners">,
    });
    revalidatePath("/admin/banners");
    revalidatePath("/");
    revalidatePath("/shop");
  }

  const defaultStartIso = new Date().toISOString().slice(0, 16);
  const defaultEndIso = new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 16);

  return (
    <main className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[32px] leading-tight tracking-tight text-[#161616]">
          Banners
        </h1>
        <span className="tabular text-[12.5px] text-[#5C5C5C]">
          {banners.filter((b) => b.live).length} active on storefront
        </span>
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-8">
          {banners.length === 0 ? (
            <Card>
              <CardContent>
                <p className="py-8 text-center text-[13px] text-[#6E6E6E]">
                  0 scheduled promo strips.
                </p>
              </CardContent>
            </Card>
          ) : (
            banners.map((banner) => {
              const previewCls =
                banner.theme === "accent"
                  ? "bg-[#C2410C] text-white"
                  : banner.theme === "light"
                    ? "bg-[#F3EFE7] text-[#0E0E0E] ring-1 ring-[#E4E4E0]"
                    : "bg-[#0E0E0E] text-white";

              return (
                <Card key={banner._id}>
                  <CardHeader>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle>{banner.label || "Promo strip"}</CardTitle>
                      <StatusPill
                        status={
                          banner.state === "live"
                            ? "on_now"
                            : banner.state === "scheduled"
                              ? "scheduled"
                              : "off"
                        }
                      />
                      <span className="rounded-[5px] bg-[#F4F4F1] px-2 py-0.5 text-[11px] font-medium capitalize text-[#5C5C5C]">
                        {banner.theme} theme
                      </span>
                    </div>

                    <BannerRowControls
                      id={String(banner._id)}
                      enabled={banner.enabled}
                      onToggle={toggleEnabled}
                      onDelete={removeBanner}
                    />
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    <div className={`rounded-[8px] px-4 py-2 text-center text-[13px] font-medium ${previewCls}`}>
                      {banner.headline}
                      {banner.linkText ? <span className="ml-2 underline">{banner.linkText}</span> : null}
                    </div>
                    {banner.body ? (
                      <p className="text-[12.5px] text-[#5C5C5C]">{banner.body}</p>
                    ) : null}
                  </CardContent>
                  <CardFooter>
                    <span className="tabular">
                      {formatDateTime(banner.startsAt)} to {formatDateTime(banner.endsAt)}
                    </span>
                    <span className="font-mono text-[11.5px]">{banner.href}</span>
                  </CardFooter>
                </Card>
              );
            })
          )}
        </div>

        <Card className="xl:col-span-4">
          <CardHeader>
            <CardTitle>Schedule promo banner</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={createBanner} className="space-y-3 text-[13px]">
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Internal label</span>
                <input
                  name="label"
                  placeholder="Founder's Pack launch"
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/20"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Storefront headline</span>
                <input
                  name="headline"
                  required
                  placeholder="Free standard delivery over R1,000"
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/20"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Optional note</span>
                <input
                  name="body"
                  placeholder="Shown in desk notes"
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/20"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#5C5C5C]">Link text</span>
                  <input
                    name="linkText"
                    defaultValue="Shop"
                    className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#5C5C5C]">Target path</span>
                  <input
                    name="href"
                    defaultValue="/shop"
                    className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 font-mono outline-none focus:border-[#C2410C]"
                  />
                </label>
              </div>

              <div className="space-y-1">
                <span className="block text-[12px] font-medium text-[#5C5C5C]">Banner theme</span>
                <SelectMenu
                  name="theme"
                  defaultValue="dark"
                  options={[
                    { value: "dark", label: "Dark (OBT Ink)" },
                    { value: "light", label: "Light (OBT Bone)" },
                    { value: "accent", label: "Accent (OBT Ember)" },
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#5C5C5C]">Starts</span>
                  <input
                    name="startsAt"
                    type="datetime-local"
                    defaultValue={defaultStartIso}
                    className="tabular h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-2.5 text-[12px] outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#5C5C5C]">Ends</span>
                  <input
                    name="endsAt"
                    type="datetime-local"
                    defaultValue={defaultEndIso}
                    className="tabular h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-2.5 text-[12px] outline-none"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="mt-2 h-9 w-full rounded-[8px] bg-[#161616] text-[13px] font-medium text-white hover:bg-black"
              >
                Create banner
              </button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
