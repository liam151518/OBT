export const DEFAULT_STOCK = 50;

export function stockForSize(
  stockBySize: Record<string, number> | undefined,
  size: string,
) {
  const value = stockBySize?.[size];
  return typeof value === "number" && Number.isFinite(value) ? value : DEFAULT_STOCK;
}

export function stockMap(
  stockBySize: Record<string, number> | undefined,
  sizes: string[],
) {
  return Object.fromEntries(sizes.map((size) => [size, stockForSize(stockBySize, size)]));
}

export type StockMove = {
  slug: string;
  color: string;
  size: string;
  units: number;
};

export function demandForLine(line: {
  slug: string;
  color: string;
  size: string;
  qty: number;
  packSize: number;
  founderPack?: boolean;
  founderColors?: string[];
}): StockMove[] {
  const qty = Math.max(0, Math.round(line.qty));
  if (qty === 0) return [];
  if (line.founderPack && line.founderColors && line.founderColors.length > 0) {
    return line.founderColors.map((color) => ({
      slug: line.slug,
      color,
      size: line.size,
      units: qty,
    }));
  }
  const units = qty * Math.max(1, Math.round(line.packSize));
  return [{ slug: line.slug, color: line.color, size: line.size, units }];
}
