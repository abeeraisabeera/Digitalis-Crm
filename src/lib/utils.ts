import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function splitDisplayName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: null, lastName: null };
  if (parts.length === 1) return { firstName: parts[0], lastName: null };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

export function normalizeDomain(domain: string | null | undefined) {
  if (!domain) return null;
  const cleaned = domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "")
    .replace(/\s+/g, "");
  if (!cleaned || cleaned === "_" || cleaned === "-" || cleaned === "—") {
    return null;
  }
  return cleaned;
}

export function isBlankCompany(name: string | null | undefined) {
  if (!name) return true;
  const cleaned = name.trim();
  return cleaned === "" || cleaned === "—" || cleaned === "-" || cleaned === "_";
}

export function formatRelativeDays(days: number | null | undefined) {
  if (days == null || Number.isNaN(days)) return "—";
  if (days === 0) return "Today";
  if (days === 1) return "1 day";
  return `${days} days`;
}

/** Only allow same-app relative paths for post-save redirects. */
export function safeReturnPath(
  raw: string | null | undefined,
  fallback = "/contacts",
) {
  if (!raw) return fallback;
  let value = raw.trim();
  try {
    value = decodeURIComponent(value);
  } catch {
    return fallback;
  }
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("://") ||
    value.includes("\\") ||
    value.includes("\0")
  ) {
    return fallback;
  }
  return value.slice(0, 500);
}

/** Escape LIKE wildcards so user search cannot widen matches unintentionally. */
export function escapeLikePattern(raw: string) {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}
