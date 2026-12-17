import { coldStatusClasses } from "@/lib/cold-status";
import { cn } from "@/lib/utils";

export function ColdStatusBadge({ status }: { status: string }) {
  const meta = coldStatusClasses(status);
  return (
    <span className={cn("badge", meta.soft, meta.tone)}>{meta.label}</span>
  );
}
