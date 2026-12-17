import {
  coldOutreachStatuses,
  type ColdOutreachStatus,
} from "@/db/schema";

export const coldStatusSelectOptions = [...coldOutreachStatuses];

export const coldStatusMeta: Record<
  ColdOutreachStatus,
  { label: string; tone: string; soft: string }
> = {
  Retainer: {
    label: "Retainer ★",
    tone: "text-emerald-950",
    soft: "bg-emerald-100 border-emerald-300 ring-1 ring-emerald-200",
  },
  Converted: {
    label: "Converted",
    tone: "text-teal-800",
    soft: "bg-teal-50 border-teal-200",
  },
  Connected: {
    label: "Connected",
    tone: "text-sky-800",
    soft: "bg-sky-50 border-sky-200",
  },
  "Invite Sent": {
    label: "Invite Sent",
    tone: "text-blue-800",
    soft: "bg-blue-50 border-blue-200",
  },
  Unengaged: {
    label: "Unengaged",
    tone: "text-stone-700",
    soft: "bg-stone-100 border-stone-200",
  },
  "On-Hold": {
    label: "On-Hold",
    tone: "text-amber-800",
    soft: "bg-amber-50 border-amber-200",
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

export function normalizeColdStatus(
  raw: string | null | undefined,
): ColdOutreachStatus {
  const value = (raw ?? "").trim();
  if (!value) return "Unengaged";

  const lower = value.toLowerCase().replace(/[_]+/g, " ").replace(/\s+/g, " ");

  const aliases: Record<string, ColdOutreachStatus> = {
    "on-hold": "On-Hold",
    onhold: "On-Hold",
    "on hold": "On-Hold",
    "invite sent": "Invite Sent",
    invitesent: "Invite Sent",
    invite: "Invite Sent",
    unengaged: "Unengaged",
    "not interested": "Unengaged",
    "notinterested": "Unengaged",
    connected: "Connected",
    connecting: "Connected",
    ghosted: "Ghosted",
    converted: "Converted",
    retainer: "Retainer",
    lost: "Lost",
    closed: "Lost",
  };

  if (aliases[lower]) return aliases[lower];

  const exact = coldOutreachStatuses.find(
    (status) => status.toLowerCase() === lower,
  );
  return exact ?? "Unengaged";
}

export function coldStatusClasses(status: string) {
  const key = normalizeColdStatus(status);
  return coldStatusMeta[key];
}
