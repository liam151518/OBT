import { fetchQuery } from "convex/nextjs";
import { api } from "../../../../convex/_generated/api";
import { staffClient } from "@/lib/session";
import { ProductsWorkspaceClient, type BroadcastItem, type DeskProductItem } from "./product-editor";

export const dynamic = "force-dynamic";

export default async function ProductsDeskPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const secret = await staffClient();
  const selectedId = (await searchParams).id ?? null;

  const [products, broadcasts] = await Promise.all([
    fetchQuery(api.catalog.listForDesk, { secret }),
    fetchQuery(api.desk.listAllBroadcasts, { secret }),
  ]);

  return (
    <main>
      <ProductsWorkspaceClient
        products={products as unknown as DeskProductItem[]}
        selectedId={selectedId}
        broadcasts={broadcasts as unknown as BroadcastItem[]}
      />
    </main>
  );
}
