"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ChevronDown, ChevronUp } from "lucide-react";
import { IconSelect } from "@/components/ui/icon-select";
import { StatusBadge } from "@/components/ui/status-badge";
import type { PeriodBasis } from "@/db/queries/analytics";
import { cn } from "@/lib/utils";

const MONTHS = [
  { value: "", label: "Whole year" },
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

const DEFAULT_VISIBLE = 5;

export function PeriodExplorerControls({
  years,
  year,
  month,
  basis,
  monthOptions,
}: {
  years: number[];
  year: number;
  month: number | null;
  basis: PeriodBasis;
  monthOptions: { month: string; label: string; value: number }[];
}) {
  return (
    <div className="space-y-3">
      <form className="filter-bar items-center">
        <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-soft">
          <span className="shrink-0">Look up by</span>
          <IconSelect
            name="basis"
            defaultValue={basis}
            compact
            className="w-[12rem]"
            icon="Clock3"
            aria-label="Look up by"
          >
            <option value="contact">Contact Date</option>
            <option value="interaction">Last interaction</option>
          </IconSelect>
        </label>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-soft">
          <span className="shrink-0">Year</span>
          <IconSelect
            name="year"
            defaultValue={String(year)}
            compact
            className="w-[7.5rem]"
            icon="CalendarDays"
            aria-label="Year"
          >
            {years.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </IconSelect>
        </label>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-soft">
          <span className="shrink-0">Month</span>
          <IconSelect
            name="month"
            defaultValue={month ? String(month) : ""}
            compact
            className="w-[10rem]"
            icon="CalendarRange"
            aria-label="Month"
          >
            {MONTHS.map((item) => (
              <option key={item.value || "all"} value={item.value}>
                {item.label}
              </option>
            ))}
          </IconSelect>
        </label>
        <button type="submit" className="filter-chip is-active">
          Show clients
        </button>
      </form>

      {monthOptions.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          <Link
            href={`/analytics?basis=${basis}&year=${year}`}
            className={cn("filter-chip", !month && "is-active")}
          >
            All {year}
          </Link>
          {monthOptions.map((item) => {
            const monthNumber = Number(item.month.split("-")[1]);
            return (
              <Link
                key={item.month}
                href={`/analytics?basis=${basis}&year=${year}&month=${monthNumber}`}
                className={cn("filter-chip", month === monthNumber && "is-active")}
              >
                {item.label}
                <span className="ml-1 text-[0.7rem] opacity-70">{item.value}</span>
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function PeriodClientTable({
  rows,
  label,
  basis,
  returnTo,
}: {
  rows: {
    id: string;
    displayName: string;
    email: string | null;
    relationshipStatus: string;
    firstContactDate: string | null;
    lastInteractionAt: Date | string | null;
    companyName: string | null;
    companyDomain: string | null;
  }[];
  label: string;
  basis: PeriodBasis;
  returnTo: string;
}) {
  const [expanded, setExpanded] = useState(false);

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-ink-soft">
        No clients found for {label} using{" "}
        {basis === "contact" ? "Contact Date" : "Last interaction"}.
      </div>
    );
  }

  const canToggle = rows.length > DEFAULT_VISIBLE;
  const visibleRows =
    expanded || !canToggle ? rows : rows.slice(0, DEFAULT_VISIBLE);
  const hiddenCount = rows.length - DEFAULT_VISIBLE;

  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-muted px-4 py-3">
        <p className="text-sm font-medium text-ink">
          {rows.length} client{rows.length === 1 ? "" : "s"} · {label}
          {canToggle && !expanded ? (
            <span className="ml-2 font-normal text-ink-soft">
              (showing {DEFAULT_VISIBLE})
            </span>
          ) : null}
        </p>
        <p className="text-xs text-ink-soft">
          Based on {basis === "contact" ? "Contact Date" : "Last interaction"}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-surface text-ink-soft">
            <tr>
              <th className="px-4 py-2.5 font-medium">Client</th>
              <th className="px-4 py-2.5 font-medium">Company</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Contact Date</th>
              <th className="px-4 py-2.5 font-medium">Last interaction</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visibleRows.map((row) => (
              <tr key={row.id} className="hover:bg-surface-muted/70">
                <td className="px-4 py-2.5">
                  <Link
                    href={`/contacts/${row.id}?returnTo=${encodeURIComponent(returnTo)}`}
                    className="font-medium hover:text-brand"
                  >
                    {row.displayName}
                  </Link>
                  <p className="text-xs text-ink-soft">{row.email ?? "No email"}</p>
                </td>
                <td className="px-4 py-2.5 text-ink-soft">
                  <p>{row.companyName ?? "—"}</p>
                  <p className="text-xs">{row.companyDomain ?? ""}</p>
                </td>
                <td className="px-4 py-2.5">
                  <StatusBadge status={row.relationshipStatus} />
                </td>
                <td className="px-4 py-2.5 text-ink-soft">
                  {row.firstContactDate
                    ? format(new Date(row.firstContactDate), "dd MMM yyyy")
                    : "—"}
                </td>
                <td className="px-4 py-2.5 text-ink-soft">
                  {row.lastInteractionAt
                    ? format(new Date(row.lastInteractionAt), "dd MMM yyyy")
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canToggle ? (
        <div className="border-t border-line bg-surface-muted/60 px-4 py-3">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition hover:text-brand-strong"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-4 w-4" aria-hidden />
                Show less
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" aria-hidden />
                Show {hiddenCount} more
              </>
            )}
          </button>
        </div>
      ) : null}
    </div>
  );
}
