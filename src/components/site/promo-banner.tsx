import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { api } from "../../../convex/_generated/api";

export async function PromoBanner() {
  let banners: { _id: string; live: boolean; href: string; headline: string; theme: string }[] = [];
  try {
    banners = await fetchQuery(api.desk.listBanners, {});
  } catch {
    return null;
  }
  const live = banners.find((banner) => banner.live);
  if (!live) return null;
  const tone =
    live.theme === "accent"
      ? "bg-ember text-white"
      : live.theme === "light"
        ? "bg-bone text-ink"
        : "bg-ink text-white";
  return (
    <Link href={live.href} className={`block px-4 py-2 text-center text-sm ${tone}`}>
      {live.headline}
    </Link>
  );
}
