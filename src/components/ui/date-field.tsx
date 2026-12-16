import { CalendarDays } from "lucide-react";

/** Native calendar picker with a visible calendar affordance. */
export function DateField({
  name,
  label,
  hint,
  defaultValue,
  required = false,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      {hint ? <span className="mt-0.5 block text-xs font-normal text-ink-soft">{hint}</span> : null}
      <span className="relative mt-1.5 block">
        <CalendarDays
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-soft"
          aria-hidden
        />
        <input
          type="date"
          name={name}
          required={required}
          defaultValue={defaultValue || undefined}
          className="input-field has-leading-icon"
        />
      </span>
    </label>
  );
}

export function toDateInputValue(value: Date | string | null | undefined) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
