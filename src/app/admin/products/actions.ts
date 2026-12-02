"use server";

import { fetchMutation } from "convex/nextjs";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { staffClient } from "@/lib/session";

function revalidateStore(slug?: string, id?: string) {
  revalidatePath("/admin/products");
  if (id) revalidatePath(`/admin/products/${id}`);
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/shop/male");
  revalidatePath("/shop/female");
  if (slug) revalidatePath(`/product/${slug}`);
}

export async function saveProductAction(formData: FormData) {
  const secret = await staffClient();
  const rawId = String(formData.get("id") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim().toLowerCase();
  const sizesRaw = String(formData.get("sizes") ?? "");
  const sizes = sizesRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const saleRaw = formData.get("salePrice");
  const salePrice = saleRaw && String(saleRaw).trim() !== "" ? Number(saleRaw) : undefined;

  const savedId = await fetchMutation(api.catalog.upsertProduct, {
    secret,
    id: rawId ? (rawId as Id<"products">) : undefined,
    slug,
    name: String(formData.get("name") ?? "").trim(),
    category: String(formData.get("category") ?? "Tees").trim(),
    summary: String(formData.get("summary") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    material: String(formData.get("material") ?? "").trim(),
    fit: String(formData.get("fit") ?? "").trim(),
    price: Number(formData.get("price") ?? 0),
    cost: Number(formData.get("cost") ?? 0),
    status: (String(formData.get("status") || "live") as "live" | "draft" | "archived"),
    onSale: formData.get("onSale") === "on",
    salePrice,
    packEligible: formData.get("packEligible") === "on",
    sizes: sizes.length > 0 ? sizes : undefined,
  });

  revalidateStore(slug, String(savedId));
  return String(savedId);
}

export async function addVariantAction(formData: FormData) {
  const secret = await staffClient();
  const productId = String(formData.get("productId")) as Id<"products">;
  const slug = String(formData.get("slug") ?? "");
  await fetchMutation(api.catalog.saveVariant, {
    secret,
    productId,
    name: String(formData.get("variantName") ?? "").trim(),
    hex: String(formData.get("variantHex") ?? "#0e0e0e").trim(),
    src: String(formData.get("variantSrc") ?? "").trim() || undefined,
  });
  revalidateStore(slug, String(productId));
}

export async function removeVariantAction(variantId: string, slug: string, productId: string) {
  const secret = await staffClient();
  await fetchMutation(api.catalog.deleteVariant, {
    secret,
    variantId: variantId as Id<"productVariants">,
  });
  revalidateStore(slug, productId);
}

export async function getProductPhotoUploadUrl() {
  const secret = await staffClient();
  return await fetchMutation(api.catalog.generateUploadUrl, { secret });
}

export async function attachUploadedPhotoAction(args: {
  productId: string;
  slug: string;
  storageId?: string;
  path?: string;
  variantId?: string;
}) {
  const secret = await staffClient();
  await fetchMutation(api.catalog.addProductPhoto, {
    secret,
    productId: args.productId as Id<"products">,
    variantId: args.variantId ? (args.variantId as Id<"productVariants">) : undefined,
    storageId: args.storageId ? (args.storageId as Id<"_storage">) : undefined,
    path: args.path,
  });
  revalidateStore(args.slug, args.productId);
}

export async function movePhotoAction(
  photoId: string,
  direction: "up" | "down",
  slug: string,
  productId: string,
) {
  const secret = await staffClient();
  await fetchMutation(api.catalog.reorderProductPhoto, {
    secret,
    photoId: photoId as Id<"productPhotos">,
    direction,
  });
  revalidateStore(slug, productId);
}

export async function deletePhotoAction(photoId: string, slug: string, productId: string) {
  const secret = await staffClient();
  await fetchMutation(api.catalog.deleteProductPhoto, {
    secret,
    photoId: photoId as Id<"productPhotos">,
  });
  revalidateStore(slug, productId);
}

export async function postBroadcastAction(formData: FormData) {
  const secret = await staffClient();
  const discountRaw = String(formData.get("discountPercent") ?? "").trim();
  const daysRaw = Number(formData.get("days") ?? 10);
  await fetchMutation(api.desk.saveBroadcast, {
    secret,
    title: String(formData.get("title") ?? "").trim(),
    body: String(formData.get("body") ?? "").trim(),
    code: String(formData.get("code") ?? "").trim() || undefined,
    discountPercent: discountRaw && Number(discountRaw) > 0 ? Number(discountRaw) : undefined,
    days: daysRaw > 0 ? daysRaw : 10,
  });
  revalidatePath("/admin/products");
  revalidatePath("/account");
}

export async function saveStockAction(formData: FormData) {
  const secret = await staffClient();
  const variantId = String(formData.get("variantId") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const productId = String(formData.get("productId") ?? "");
  const sizes = String(formData.get("sizes") ?? "")
    .split(",")
    .map((size) => size.trim())
    .filter(Boolean);
  const stockBySize: Record<string, number> = {};
  for (const size of sizes) {
    const raw = Number(formData.get(`stock_${size}`));
    stockBySize[size] = Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 50;
  }
  await fetchMutation(api.catalog.setVariantStock, {
    secret,
    variantId: variantId as Id<"productVariants">,
    stockBySize,
  });
  revalidateStore(slug, productId);
}

export async function removeBroadcastAction(id: string) {
  const secret = await staffClient();
  await fetchMutation(api.desk.deleteBroadcast, {
    secret,
    id: id as Id<"broadcasts">,
  });
  revalidatePath("/admin/products");
  revalidatePath("/account");
}
