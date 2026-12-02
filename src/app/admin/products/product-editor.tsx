"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ConfirmDelete,
  DeskNumber,
  Segmented,
  SelectMenu,
  StatusPill,
  SwitchToggle,
} from "@/components/desk/ui/primitives";
import { formatCents, formatMajor, formatShortDate } from "@/lib/format";
import {
  addVariantAction,
  attachUploadedPhotoAction,
  deletePhotoAction,
  getProductPhotoUploadUrl,
  movePhotoAction,
  postBroadcastAction,
  removeBroadcastAction,
  removeVariantAction,
  saveProductAction,
  saveStockAction,
} from "./actions";

export type DeskProductItem = {
  _id: string;
  slug: string;
  name: string;
  category: string;
  summary?: string;
  description?: string;
  material?: string;
  fit?: string;
  price?: number;
  cost?: number;
  status?: "live" | "draft" | "archived";
  onSale?: boolean;
  salePrice?: number;
  packEligible?: boolean;
  resolvedSizes: string[];
  representative: { src: string };
  variants: {
    id: string;
    name: string;
    hex: string;
    src: string;
    images: string[];
    stockBySize?: Record<string, number>;
  }[];
  photos: { id: string; variantId: string | null; url: string; sortOrder: number }[];
  soldQty: number;
  revenueCents: number;
  costCents: number;
};

export type BroadcastItem = {
  _id: string;
  title: string;
  body: string;
  code?: string;
  discountPercent?: number;
  startsAt: number;
  endsAt: number;
  active: boolean;
};

export function ProductsWorkspaceClient({
  products,
  selectedId,
  broadcasts,
}: {
  products: DeskProductItem[];
  selectedId: string | null;
  broadcasts: BroadcastItem[];
}) {
  const router = useRouter();
  const [segment, setSegment] = useState<"all" | "live" | "draft" | "archived">("all");
  const [search, setSearch] = useState("");
  const [creatingNew, setCreatingNew] = useState(false);

  const selected = creatingNew
    ? null
    : products.find((p) => p._id === selectedId) ?? products[0] ?? null;

  const counts = {
    all: products.length,
    live: products.filter((p) => (p.status ?? "live") === "live").length,
    draft: products.filter((p) => p.status === "draft").length,
    archived: products.filter((p) => p.status === "archived").length,
  };

  const visibleProducts = products.filter((p) => {
    const st = p.status ?? "live";
    if (segment !== "all" && st !== segment) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!`${p.name} ${p.slug} ${p.category}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[32px] leading-tight tracking-tight text-[#161616]">
          Pricing & range
        </h1>
        <button
          type="button"
          onClick={() => setCreatingNew(true)}
          className="inline-flex h-9 items-center rounded-[8px] bg-[#161616] px-3.5 text-[13px] font-medium text-white hover:bg-black"
        >
          New product
        </button>
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-[320px_1fr]">
        {/* Left column: searchable/segmented product list */}
        <Card className="py-3">
          <div className="space-y-2.5 px-4">
            <Segmented
              value={segment}
              onChange={(val) => setSegment(val as typeof segment)}
              options={[
                { value: "all", label: "All", count: counts.all },
                { value: "live", label: "Live", count: counts.live },
                { value: "draft", label: "Draft", count: counts.draft },
                { value: "archived", label: "Archived", count: counts.archived },
              ]}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search range…"
              className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 text-[13px] outline-none placeholder:text-[#6E6E6E] focus:border-[#C2410C]"
            />
          </div>

          <div className="divide-y divide-[#E4E4E0] border-t border-[#E4E4E0]">
            {visibleProducts.length === 0 ? (
              <p className="px-4 py-8 text-center text-[12.5px] text-[#6E6E6E]">0 products</p>
            ) : (
              visibleProducts.map((item) => {
                const active = !creatingNew && selected?._id === item._id;
                const price = item.onSale && item.salePrice ? item.salePrice : (item.price ?? 0);
                const cost = item.cost ?? 0;
                const marginPct = price > 0 ? Math.round(((price - cost) / price) * 100) : 0;

                return (
                  <Link
                    key={item._id}
                    href={`/admin/products/${item._id}`}
                    onClick={() => setCreatingNew(false)}
                    className={`flex items-center gap-3 px-4 py-3 text-[13px] transition-colors ${
                      active ? "bg-[#F4F4F1]" : "bg-white hover:bg-[#FAFAF8]"
                    }`}
                  >
                    <img
                      src={item.representative.src || "/products/solid-color-t-shirt-black-1.webp"}
                      alt={item.name}
                      width={36}
                      height={45}
                      className="h-[45px] w-[36px] shrink-0 rounded-[4px] border border-[#E4E4E0] bg-white object-contain"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-semibold text-[#161616]">{item.name}</span>
                        <span className="tabular font-semibold text-[#161616]">
                          {formatMajor(price)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11.5px] text-[#5C5C5C]">
                        <span className="tabular">
                          {marginPct}% margin · {item.soldQty} sold
                        </span>
                        <StatusPill status={item.status ?? "live"} />
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </Card>

        {/* Right column: ProductEditor + Broadcasts */}
        <div className="space-y-5">
          <ProductEditorPane
            key={creatingNew ? "new-product" : (selected?._id ?? "empty")}
            product={selected}
            isNew={creatingNew}
            onSaved={(id) => {
              setCreatingNew(false);
              router.push(`/admin/products/${id}`);
              router.refresh();
            }}
          />

          {/* Member Broadcasts card */}
          <Card>
            <CardHeader>
              <CardTitle>Member newsletter broadcasts</CardTitle>
              <CardAction>
                <span>Customers read-only in /account</span>
              </CardAction>
            </CardHeader>
            <CardContent className="grid gap-5 lg:grid-cols-2">
              <form action={postBroadcastAction} className="space-y-3 text-[13px]">
                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#5C5C5C]">Post title</span>
                  <input
                    name="title"
                    required
                    placeholder="Early access note"
                    className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[12px] font-medium text-[#5C5C5C]">Body</span>
                  <textarea
                    name="body"
                    required
                    rows={3}
                    placeholder="Short, grounded note to account holders…"
                    className="w-full rounded-[8px] border border-[#E4E4E0] bg-white p-3 outline-none focus:border-[#C2410C]"
                  />
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <label className="block space-y-1">
                    <span className="text-[12px] font-medium text-[#5C5C5C]">Promo code</span>
                    <input
                      name="code"
                      placeholder="STEWARD10"
                      className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-2.5 font-mono uppercase outline-none focus:border-[#C2410C]"
                    />
                  </label>
                  <div className="space-y-1">
                    <span className="block text-[12px] font-medium text-[#5C5C5C]">Discount</span>
                    <DeskNumber name="discountPercent" defaultValue={0} min={0} max={50} suffix="%" />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[12px] font-medium text-[#5C5C5C]">Window</span>
                    <DeskNumber name="days" defaultValue={10} min={1} max={90} suffix="d" />
                  </div>
                </div>
                <button
                  type="submit"
                  className="h-9 rounded-[8px] bg-[#161616] px-4 text-[13px] font-medium text-white hover:bg-black"
                >
                  Publish broadcast
                </button>
              </form>

              <div className="space-y-2">
                {broadcasts.length === 0 ? (
                  <p className="rounded-[8px] border border-[#E4E4E0] bg-[#FAFAF8] p-4 text-[12.5px] text-[#6E6E6E]">
                    0 broadcasts posted.
                  </p>
                ) : (
                  broadcasts.slice(0, 6).map((post) => (
                    <div
                      key={post._id}
                      className="flex items-start justify-between gap-3 rounded-[8px] border border-[#E4E4E0] bg-[#FAFAF8] p-3 text-[12.5px]"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#161616]">{post.title}</span>
                          {post.code ? (
                            <span className="rounded bg-white px-1.5 py-0.2 font-mono text-[11px] ring-1 ring-[#E4E4E0]">
                              {post.code} {post.discountPercent ? `(-${post.discountPercent}%)` : ""}
                            </span>
                          ) : null}
                          <StatusPill
                            status={post.active ? "active" : "off"}
                            label={post.active ? "Active" : "Expired"}
                          />
                        </div>
                        <p className="line-clamp-2 text-[#5C5C5C]">{post.body}</p>
                        <p className="tabular text-[11px] text-[#6E6E6E]">
                          Ends {formatShortDate(post.endsAt)}
                        </p>
                      </div>
                      <ConfirmDelete onConfirm={() => removeBroadcastAction(post._id)} />
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ProductEditorPane({
  product,
  isNew,
  onSaved,
}: {
  product: DeskProductItem | null;
  isNew: boolean;
  onSaved: (id: string) => void;
}) {
  const [price, setPrice] = useState(product?.price ?? 550);
  const [cost, setCost] = useState(product?.cost ?? 210);
  const [onSale, setOnSale] = useState(Boolean(product?.onSale));
  const [salePrice, setSalePrice] = useState(product?.salePrice ?? Math.round((product?.price ?? 550) * 0.9));
  const [uploading, setUploading] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [isPending, startTransition] = useTransition();

  const effectiveShelf = onSale && salePrice > 0 ? salePrice : price;
  const liveMarginPct =
    effectiveShelf > 0 ? Math.round(((effectiveShelf - cost) / effectiveShelf) * 100) : 0;

  async function handlePhotoUpload(file: File | null) {
    if (!file || !product) return;
    setUploading(true);
    try {
      const uploadUrl = await getProductPhotoUploadUrl();
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type || "image/webp" },
        body: file,
      });
      if (!res.ok) throw new Error("Upload failed");
      const json = (await res.json()) as { storageId?: string };
      if (json.storageId) {
        await attachUploadedPhotoAction({
          productId: product._id,
          slug: product.slug,
          storageId: json.storageId,
        });
      }
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2.5">
            <CardTitle>{isNew ? "Create catalogue piece" : product?.name ?? "Product editor"}</CardTitle>
            {!isNew && product ? (
              <Link
                href={`/product/${product.slug}`}
                className="text-[12px] font-medium text-[#5C5C5C] underline hover:text-[#161616]"
              >
                View on shop ↗
              </Link>
            ) : null}
          </div>
          <CardAction>
            <span className="tabular rounded-[6px] bg-[#F0FDF4] px-2 py-0.5 font-semibold text-[#166534]">
              Gross margin: {liveMarginPct}% ({formatMajor(Math.max(0, effectiveShelf - cost))})
            </span>
          </CardAction>
        </CardHeader>

        <CardContent>
          <form
            action={(formData) => {
              startTransition(async () => {
                const id = await saveProductAction(formData);
                setSavedNotice("Saved live shelf pricing & details.");
                onSaved(id);
              });
            }}
            className="space-y-4 text-[13px]"
          >
            <input type="hidden" name="id" value={isNew ? "" : (product?._id ?? "")} />

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Product name</span>
                <input
                  name="name"
                  required
                  defaultValue={isNew ? "" : (product?.name ?? "")}
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Slug</span>
                <input
                  name="slug"
                  required
                  defaultValue={isNew ? "" : (product?.slug ?? "")}
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 font-mono outline-none focus:border-[#C2410C]"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Category</span>
                <input
                  name="category"
                  defaultValue={isNew ? "Tees" : (product?.category ?? "Tees")}
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Material</span>
                <input
                  name="material"
                  defaultValue={isNew ? "" : (product?.material ?? "100% heavyweight combed cotton")}
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Fit</span>
                <input
                  name="fit"
                  defaultValue={isNew ? "" : (product?.fit ?? "Athletic relaxed")}
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#5C5C5C]">Summary line</span>
              <input
                name="summary"
                defaultValue={isNew ? "" : (product?.summary ?? "")}
                className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[12px] font-medium text-[#5C5C5C]">Description</span>
              <textarea
                name="description"
                rows={3}
                defaultValue={isNew ? "" : (product?.description ?? "")}
                className="w-full rounded-[8px] border border-[#E4E4E0] bg-white p-3 outline-none focus:border-[#C2410C]"
              />
            </label>

            <div className="grid gap-4 rounded-[8px] border border-[#E4E4E0] bg-[#FAFAF8] p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <span className="block text-[12px] font-medium text-[#5C5C5C]">Shelf price (ZAR)</span>
                <DeskNumber
                  name="price"
                  value={price}
                  onChange={setPrice}
                  min={1}
                  max={50_000}
                  step={10}
                  prefix="R"
                />
              </div>

              <div className="space-y-1">
                <span className="block text-[12px] font-medium text-[#5C5C5C]">Unit cost (server-only)</span>
                <DeskNumber
                  name="cost"
                  value={cost}
                  onChange={setCost}
                  min={0}
                  max={50_000}
                  step={10}
                  prefix="R"
                />
              </div>

              <div className="space-y-1">
                <span className="block text-[12px] font-medium text-[#5C5C5C]">Catalogue status</span>
                <SelectMenu
                  name="status"
                  defaultValue={product?.status ?? "live"}
                  options={[
                    { value: "live", label: "Live on storefront" },
                    { value: "draft", label: "Draft (hidden)" },
                    { value: "archived", label: "Archived" },
                  ]}
                />
              </div>

              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Sizes (comma-separated)</span>
                <input
                  name="sizes"
                  defaultValue={
                    isNew
                      ? "S, M, L, XL, 2XL"
                      : (product?.resolvedSizes.join(", ") ?? "S, M, L, XL")
                  }
                  className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 outline-none focus:border-[#C2410C]"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex flex-wrap items-center gap-5">
                <SwitchToggle
                  name="packEligible"
                  defaultChecked={Boolean(product?.packEligible)}
                  label="3-Pack / 5-Pack / Founder's Pack eligible"
                />
                <SwitchToggle
                  name="onSale"
                  checked={onSale}
                  onChange={setOnSale}
                  label="On sale"
                />
                {onSale ? (
                  <DeskNumber
                    name="salePrice"
                    value={salePrice}
                    onChange={setSalePrice}
                    min={1}
                    max={50_000}
                    step={10}
                    prefix="R"
                  />
                ) : null}
              </div>

              <div className="flex items-center gap-3">
                {savedNotice ? (
                  <span className="text-[12px] font-medium text-[#166534]">{savedNotice}</span>
                ) : null}
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex h-9 items-center rounded-[8px] bg-[#C2410C] px-4 text-[13px] font-medium text-white hover:bg-[#A33509] disabled:opacity-50"
                >
                  {isPending ? "Saving…" : "Save live shelf"}
                </button>
              </div>
            </div>
          </form>
        </CardContent>
        {!isNew && product ? (
          <CardFooter>
            <span className="tabular">
              Recognised sales: {product.soldQty} units · {formatCents(product.revenueCents)} revenue
            </span>
            <span className="tabular">
              Historical COGS: {formatCents(product.costCents)}
            </span>
          </CardFooter>
        ) : null}
      </Card>

      {/* Colourways & Photos (when editing an existing product) */}
      {!isNew && product ? (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Colourways & swatches</CardTitle>
              <span className="tabular text-[12px] text-[#5C5C5C]">{product.variants.length}</span>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="divide-y divide-[#E4E4E0] rounded-[8px] border border-[#E4E4E0]">
                {product.variants.map((v) => (
                  <div key={v.id} className="space-y-3 px-3 py-3 text-[13px]">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-4 w-4 rounded-full ring-1 ring-black/15"
                          style={{ backgroundColor: v.hex }}
                        />
                        <span className="font-medium text-[#161616]">{v.name}</span>
                        <span className="font-mono text-[11px] text-[#6E6E6E]">{v.hex}</span>
                      </div>
                      <ConfirmDelete
                        onConfirm={() => removeVariantAction(v.id, product.slug, product._id)}
                      />
                    </div>
                    <form action={saveStockAction} className="space-y-2">
                      <input type="hidden" name="variantId" value={v.id} />
                      <input type="hidden" name="slug" value={product.slug} />
                      <input type="hidden" name="productId" value={product._id} />
                      <input type="hidden" name="sizes" value={product.resolvedSizes.join(",")} />
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {product.resolvedSizes.map((size) => (
                          <label key={size} className="block text-[11px] font-medium text-[#5C5C5C]">
                            {size}
                            <DeskNumber
                              name={`stock_${size}`}
                              defaultValue={v.stockBySize?.[size] ?? 50}
                              min={0}
                              step={1}
                            />
                          </label>
                        ))}
                      </div>
                      <button
                        type="submit"
                        className="h-8 rounded-[8px] bg-[#161616] px-3 text-[12px] font-medium text-white"
                      >
                        Save stock
                      </button>
                    </form>
                  </div>
                ))}
              </div>

              <form action={addVariantAction} className="grid grid-cols-[1fr_92px_auto] gap-2 pt-1">
                <input type="hidden" name="productId" value={product._id} />
                <input type="hidden" name="slug" value={product.slug} />
                <input
                  name="variantName"
                  required
                  placeholder="New colour name"
                  className="h-9 rounded-[8px] border border-[#E4E4E0] bg-white px-3 text-[12.5px] outline-none"
                />
                <input
                  name="variantHex"
                  defaultValue="#0e0e0e"
                  aria-label="Swatch hex"
                  className="h-9 rounded-[8px] border border-[#E4E4E0] bg-white px-2 font-mono text-[12px] outline-none"
                />
                <button
                  type="submit"
                  className="h-9 rounded-[8px] bg-[#161616] px-3 text-[12.5px] font-medium text-white"
                >
                  Add
                </button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Studio photos</CardTitle>
              <label className="inline-flex h-8 cursor-pointer items-center rounded-[8px] border border-[#E4E4E0] bg-white px-3 text-[12px] font-medium text-[#161616] hover:bg-[#F4F4F1]">
                <span>{uploading ? "Uploading…" : "Upload photo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => void handlePhotoUpload(e.target.files?.[0] ?? null)}
                />
              </label>
            </CardHeader>
            <CardContent className="space-y-3">
              {product.photos.length === 0 ? (
                <div className="grid grid-cols-4 gap-2">
                  {product.variants.slice(0, 4).map((v) => (
                    <div key={v.id} className="rounded-[6px] border border-[#E4E4E0] bg-white p-1.5 text-center">
                      <img
                        src={v.src}
                        alt={v.name}
                        className="mx-auto h-16 w-14 object-contain"
                      />
                      <p className="mt-1 truncate text-[10.5px] text-[#5C5C5C]">{v.name}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {product.photos.map((photo, idx) => (
                    <div
                      key={photo.id}
                      className="flex items-center justify-between gap-3 rounded-[8px] border border-[#E4E4E0] bg-white p-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <img
                          src={photo.url}
                          alt=""
                          className="h-12 w-10 rounded border border-[#E4E4E0] bg-white object-contain"
                        />
                        <span className="tabular text-[12px] text-[#5C5C5C]">Shot #{idx + 1}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void movePhotoAction(photo.id, "up", product.slug, product._id)}
                          className="h-7 w-7 rounded border border-[#E4E4E0] text-xs hover:bg-[#F4F4F1]"
                          aria-label="Move photo up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => void movePhotoAction(photo.id, "down", product.slug, product._id)}
                          className="h-7 w-7 rounded border border-[#E4E4E0] text-xs hover:bg-[#F4F4F1]"
                          aria-label="Move photo down"
                        >
                          ↓
                        </button>
                        <ConfirmDelete
                          onConfirm={() => deletePhotoAction(photo.id, product.slug, product._id)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
