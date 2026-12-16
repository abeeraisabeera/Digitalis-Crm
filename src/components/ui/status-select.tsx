"use client";

import { useTransition } from "react";
import { statusSelectOptions } from "@/lib/status-options";
import { statusClasses } from "@/lib/status";
import { cn } from "@/lib/utils";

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
  const meta = statusClasses(value);

  return (
    <form
      action={(formData) => {
        startTransition(async () => {
          await action(contactId, formData);
        });
      }}
      className={cn("inline-flex", compact ? "min-w-[150px]" : "w-full")}
    >
      <select
        name="relationshipStatus"
        defaultValue={value}
        disabled={pending}
        onChange={(event) => {
          event.currentTarget.form?.requestSubmit();
        }}
        className={cn(
          "input-field cursor-pointer font-semibold",
          compact ? "py-1.5 text-xs" : "text-sm",
          meta.soft,
          meta.tone,
          pending && "opacity-60",
        )}
        aria-label="Change relationship status"
      >
        {statusSelectOptions.map((status) => (
          <option key={status} value={status}>
            {status === "Retainer" ? "Retainer ★ (priority)" : status}
          </option>
        ))}
        {/* Keep current value selectable if it is a legacy status like Follow */}
        {!statusSelectOptions.includes(value as (typeof statusSelectOptions)[number]) && value ? (
          <option value={value}>{value}</option>
        ) : null}
      </select>
    </form>
  );
}
