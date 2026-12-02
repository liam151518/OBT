"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

export function DeskRefresh({ renderedAt }: { renderedAt?: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [stamp, setStamp] = useState(renderedAt ?? "");

  useEffect(() => {
    setStamp(
      new Intl.DateTimeFormat("en-ZA", {
        timeZone: "Africa/Johannesburg",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(new Date()),
    );
    const id = window.setInterval(() => {
      startTransition(() => {
        router.refresh();
        setStamp(
          new Intl.DateTimeFormat("en-ZA", {
            timeZone: "Africa/Johannesburg",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }).format(new Date()),
        );
      });
    }, 5 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [router]);

  return (
    <button
      type="button"
      title={stamp ? `Last updated ${stamp} SAST` : "Refresh overview"}
      onClick={() =>
        startTransition(() => {
          router.refresh();
          setStamp(
            new Intl.DateTimeFormat("en-ZA", {
              timeZone: "Africa/Johannesburg",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }).format(new Date()),
          );
        })
      }
      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#E4E4E0] bg-white px-3 text-[12.5px] font-medium text-[#161616] transition hover:bg-[#F4F4F1]"
    >
      <svg
        viewBox="0 0 16 16"
        className={`h-3.5 w-3.5 text-[#5C5C5C] ${isPending ? "animate-spin" : ""}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden
      >
        <path d="M13.5 8a5.5 5.5 0 1 1-1.5-3.8M13.5 2.5v3h-3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{isPending ? "Refreshing" : "Refresh"}</span>
    </button>
  );
}
