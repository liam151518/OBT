"use client";

import { ConfirmDelete, SwitchToggle } from "@/components/desk/ui/primitives";

export function BannerRowControls({
  id,
  enabled,
  onToggle,
  onDelete,
}: {
  id: string;
  enabled: boolean;
  onToggle: (id: string, next: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  return (
    <div className="flex items-center gap-3">
      <SwitchToggle checked={enabled} onChange={(next) => void onToggle(id, next)} label="Enabled" />
      <ConfirmDelete onConfirm={() => onDelete(id)} />
    </div>
  );
}
