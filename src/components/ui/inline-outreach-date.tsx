"use client";

import { useTransition } from "react";
import { CalendarDays } from "lucide-react";
import { toDateInputValue } from "@/components/ui/date-field";

export function InlineOutreachDate({
  contactId,
  value,
  action,
}: {
  contactId: string;
  value: Date | string | null | undefined;
  action: (contactId: string, formData: FormData) => Promise<void>;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <form
      action={(formData) => {
        startTransition(async () => {
          await action(contactId, formData);
        });
      }}
      className="relative min-w-[150px]"
      title="Contact Date from Outreach Schedule"
    >
      <CalendarDays
        className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-ink-soft"
        aria-hidden
      />
      <input
        type="date"
        name="outreachDate"
        defaultValue={toDateInputValue(value) || undefined}
        disabled={pending}
        onChange={(event) => {
          event.currentTarget.form?.requestSubmit();
        }}
        className="input-field has-leading-icon py-1.5 text-xs"
        aria-label="Contact Date"
      />
    </form>
  );
}
