"use client";

import { useSyncExternalStore } from "react";
import { trackShopEvent } from "@/lib/analytics-client";

export type CartLine = {
  id: string;
  slug: string;
  name: string;
  color: string;
  size: string;
  qty: number;
  packSize: number;
  packEligible: boolean;
  founderPack?: boolean;
  founderColors?: string[];
  unitShelfCents: number;
  unitCostCents: number;
  image?: string;
};

const KEY = "obt.bag.v1";
const EMPTY: CartLine[] = [];
let cache: CartLine[] = EMPTY;
let ready = false;
const listeners = new Set<() => void>();
let drawerOpen = false;
const drawerListeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function read(): CartLine[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as CartLine[];
    return Array.isArray(parsed) ? parsed : EMPTY;
  } catch {
    return EMPTY;
  }
}

function write(next: CartLine[]) {
  cache = next;
  ready = true;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  emit();
}

function snapshot() {
  if (typeof window === "undefined") return EMPTY;
  if (!ready) {
    cache = read();
    ready = true;
  }
  return cache;
}

function emitDrawer() {
  for (const listener of drawerListeners) listener();
}

export function openBagDrawer() {
  drawerOpen = true;
  trackShopEvent("cart_viewed", { surface: "drawer" });
  emitDrawer();
}

export function closeBagDrawer() {
  drawerOpen = false;
  emitDrawer();
}

export function useBagDrawer() {
  return useSyncExternalStore(
    (listener) => {
      drawerListeners.add(listener);
      return () => drawerListeners.delete(listener);
    },
    () => drawerOpen,
    () => false,
  );
}

export function useCartLines() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    snapshot,
    () => EMPTY,
  );
}

export function addCartLine(line: Omit<CartLine, "id">) {
  trackShopEvent("add_to_cart", {
    slug: line.slug,
    name: line.name,
    color: line.color,
    size: line.size,
    qty: line.qty,
    packSize: line.packSize,
    founderPack: Boolean(line.founderPack),
  });
  const current = snapshot();
  const existing = current.find(
    (item) =>
      item.slug === line.slug &&
      item.color === line.color &&
      item.size === line.size &&
      item.packSize === line.packSize &&
      Boolean(item.founderPack) === Boolean(line.founderPack),
  );
  if (existing) {
    write(current.map((item) => (item.id === existing.id ? { ...item, qty: item.qty + line.qty } : item)));
    return;
  }
  write([...current, { ...line, id: crypto.randomUUID() }]);
}

export function setCartQty(id: string, qty: number) {
  const current = snapshot();
  if (qty <= 0) write(current.filter((item) => item.id !== id));
  else write(current.map((item) => (item.id === id ? { ...item, qty } : item)));
}

export function setCartPack(id: string, packSize: 1 | 3 | 5) {
  write(snapshot().map((item) => (item.id === id ? { ...item, packSize, founderPack: false, founderColors: undefined } : item)));
}

export function removeCartLine(id: string) {
  write(snapshot().filter((item) => item.id !== id));
}

export function clearCart() {
  write([]);
}
