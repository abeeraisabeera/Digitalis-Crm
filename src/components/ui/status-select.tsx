"use client";

import { useState, useTransition } from "react";
import { statusSelectOptions } from "@/lib/status-options";
import { cn } from "@/lib/utils";
import { IconSelect } from "@/components/ui/icon-select";

export function StatusSelect({
  contactId,
  value,
  action,
  compact = false,
}: {
  contactId: string;
  value: string;
  action: (contactId: string, formData: FormData) => Promise<void>;
  compact?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [current, setCurrent] = useState(value);

  return (
    <div className={cn("inline-flex", compact ? "min-w-[150px]" : "w-full")}>
      <IconSelect
        name="relationshipStatus"
        value={current}
        disabled={pending}
        compact={compact}
        icon="CircleDot"
        iconMap="clientStatus"
        aria-label="Change relationship status"
        controlClassName={cn(pending && "opacity-60")}
        onChange={(event) => {
          const next = event.target.value;
          setCurrent(next);
          startTransition(async () => {
            const formData = new FormData();
            formData.set("relationshipStatus", next);
            await action(contactId, formData);
          });
        }}
      >
        {statusSelectOptions.map((status) => (
          <option key={status} value={status}>
            {status === "Retainer" ? "Retainer ★ (priority)" : status}
          </option>
        ))}
        {!statusSelectOptions.includes(value as (typeof statusSelectOptions)[number]) && value ? (
          <option value={value}>{value}</option>
        ) : null}
      </IconSelect>
    </div>
  );
}
