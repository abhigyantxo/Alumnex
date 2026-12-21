import React from "react";
import { cn, STATUS_COLORS } from "@/lib/utils";

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const color = STATUS_COLORS[status] ?? "bg-white/[0.06] text-mutedwhite border-white/15";
  const label = status.replace(/_/g, " ");
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em]",
        color,
        className
      )}
    >
      {label}
    </span>
  );
}
