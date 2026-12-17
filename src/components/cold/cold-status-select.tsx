"use client";

import { useState, useTransition } from "react";
import { coldStatusSelectOptions } from "@/lib/cold-status";
import { cn } from "@/lib/utils";
import { IconSelect } from "@/components/ui/icon-select";

export function ColdStatusSelect({
  prospectId,
  value,
  action,
  compact = false,
}: {
  prospectId: string;
  value: string;
  action: (prospectId: string, formData: FormData) => Promise<void>;
  compact?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [current, setCurrent] = useState(value);

  return (
    <div className={cn("inline-flex", compact ? "min-w-[150px]" : "w-full")}>
      <IconSelect
        name="outreachStatus"
        value={current}
        disabled={pending}
        compact={compact}
        icon="CircleDashed"
        iconMap="coldStatus"
        aria-label="Change cold outreach status"
        controlClassName={cn(pending && "opacity-60")}
        onChange={(event) => {
          const next = event.target.value;
          setCurrent(next);
          startTransition(async () => {
            const formData = new FormData();
            formData.set("outreachStatus", next);
            await action(prospectId, formData);
          });
        }}
      >
        {coldStatusSelectOptions.map((status) => (
          <option key={status} value={status}>
            {status === "Retainer" ? "Retainer ★" : status}
          </option>
        ))}
      </IconSelect>
    </div>
  );
}
