import { statusClasses } from "@/lib/status";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  const meta = statusClasses(status);
  return (
    <span className={cn("badge", meta.soft, meta.tone)}>{meta.label}</span>
  );
}
