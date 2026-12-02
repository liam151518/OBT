"use client";

import { ConfirmDelete } from "@/components/desk/ui/primitives";

export function AffiliateCardActions({
  id,
  status,
  onToggle,
  onDelete,
}: {
  id: string;
  status: "active" | "paused";
  onToggle: (id: string, next: "active" | "paused") => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onToggle(id, status === "active" ? "paused" : "active")}
        className="inline-flex h-8 items-center rounded-[8px] border border-[#E4E4E0] bg-white px-2.5 text-[12px] font-medium text-[#161616] hover:bg-[#F4F4F1]"
      >
        {status === "active" ? "Pause" : "Activate"}
      </button>
      <ConfirmDelete onConfirm={() => onDelete(id)} />
    </div>
  );
}
