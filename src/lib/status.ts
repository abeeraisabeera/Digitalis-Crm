import type { RelationshipStatus } from "@/db/schema";
import { relationshipStatuses } from "@/db/schema";

export const statusMeta: Record<
  RelationshipStatus,
  { label: string; tone: string; soft: string }
> = {
  "Active Client": {
    label: "Active Client",
    tone: "text-teal-800",
    soft: "bg-teal-50 border-teal-200",
  },
  Retainer: {
    label: "Retainer ★",
    tone: "text-emerald-950",
    soft: "bg-emerald-100 border-emerald-300 ring-1 ring-emerald-200",
  },
  "One-Off": {
    label: "One-Off",
    tone: "text-cyan-800",
    soft: "bg-cyan-50 border-cyan-200",
  },
  "Warm Lead": {
    label: "Warm Lead",
    tone: "text-sky-800",
    soft: "bg-sky-50 border-sky-200",
  },
  Reviewing: {
    label: "Reviewing",
    tone: "text-indigo-800",
    soft: "bg-indigo-50 border-indigo-200",
  },
  "Bid Sent": {
    label: "Bid Sent",
    tone: "text-blue-800",
    soft: "bg-blue-50 border-blue-200",
  },
  "On-Hold": {
    label: "On-Hold",
    tone: "text-amber-800",
    soft: "bg-amber-50 border-amber-200",
  },
  Fallow: {
    label: "Fallow",
    tone: "text-stone-700",
    soft: "bg-stone-100 border-stone-200",
  },
  Follow: {
    label: "Follow",
    tone: "text-stone-700",
    soft: "bg-stone-100 border-stone-200",
  },
  "Web Down": {
    label: "Web Down",
    tone: "text-orange-800",
    soft: "bg-orange-50 border-orange-200",
  },
  "Red Flags": {
    label: "Red Flags",
    tone: "text-rose-800",
    soft: "bg-rose-50 border-rose-200",
  },
  Ghosted: {
    label: "Ghosted",
    tone: "text-slate-700",
    soft: "bg-slate-100 border-slate-200",
  },
  Lost: {
    label: "Lost",
    tone: "text-zinc-700",
    soft: "bg-zinc-100 border-zinc-200",
  },
};

export function normalizeStatus(raw: string | null | undefined): RelationshipStatus {
  const value = (raw ?? "").trim();
  if ((relationshipStatuses as readonly string[]).includes(value)) {
    return value as RelationshipStatus;
  }
  if (value.toLowerCase() === "follow") return "Follow";
  if (value.toLowerCase() === "fallow") return "Fallow";
  return "Warm Lead";
}

export function statusClasses(status: string) {
  const key = normalizeStatus(status);
  return statusMeta[key];
}
