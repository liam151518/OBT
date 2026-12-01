"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function DeskRefresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [router]);
  return null;
}
