"use client";

import { useEffect } from "react";
import { trackShopEvent } from "@/lib/analytics-client";
import { clearCart } from "@/lib/cart-store";

export function ReturnEffects({
  completed,
  reference,
  totalCents,
}: {
  completed: boolean;
  reference?: string;
  totalCents?: number;
}) {
  useEffect(() => {
    if (!completed) return;
    clearCart();
    window.sessionStorage.removeItem("obt.promo");
    trackShopEvent("order_paid", {
      reference,
      totalCents,
    });
  }, [completed, reference, totalCents]);

  return null;
}
