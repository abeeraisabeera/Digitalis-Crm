import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function KpiCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  tone?: "default" | "brand" | "warn" | "danger" | "success";
}) {
  const tones = {
    default: "bg-surface",
    brand: "bg-brand-soft",
    warn: "bg-warn-soft",
    danger: "bg-danger-soft",
    success: "bg-success-soft",
  };

  return (
    <div className={cn("panel p-5", tones[tone])}>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-medium text-ink-soft">{label}</p>
        {icon ? <div className="text-ink-soft">{icon}</div> : null}
      </div>
      <p className="font-display text-3xl text-ink">{value}</p>
      {hint ? <p className="mt-2 text-sm text-ink-soft">{hint}</p> : null}
    </div>
  );
}
