import { isBlankCompany, normalizeDomain, splitDisplayName } from "@/lib/utils";

const PERSONAL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "yahoo.com",
  "yahoo.com.au",
  "icloud.com",
  "me.com",
  "aol.com",
  "protonmail.com",
  "proton.me",
  "mail.com",
]);

export function cleanEmail(raw?: string | null) {
  const value = (raw ?? "").trim().toLowerCase();
  if (!value || !value.includes("@")) return null;
  return value;
}

export function isPersonalDomain(domain?: string | null) {
  const normalized = normalizeDomain(domain);
  if (!normalized) return false;
  return PERSONAL_DOMAINS.has(normalized);
}

export function cleanCompanyDomain(domain?: string | null) {
  const normalized = normalizeDomain(domain);
  if (!normalized || isPersonalDomain(normalized)) return null;
  return normalized;
}

export function titleCaseToken(token: string) {
  if (!token) return token;
  if (token === token.toUpperCase() && token.length <= 3) return token;
  return token.charAt(0).toUpperCase() + token.slice(1).toLowerCase();
}

/** Turn email-as-name / Unknown / WordPress into a usable display name when possible. */
export function cleanDisplayName(rawName?: string | null, email?: string | null, company?: string | null) {
  let name = (rawName ?? "").trim().replace(/\s+/g, " ");
  const cleanMail = cleanEmail(email);
  const companyName = isBlankCompany(company) ? null : (company ?? "").trim();

  if (!name || name.toLowerCase() === "unknown" || name.toLowerCase() === "wordpress") {
    if (companyName && !companyName.includes("@")) {
      name = companyName;
    } else if (cleanMail) {
      const local = cleanMail.split("@")[0] ?? "";
      name = local
        .replace(/[._+-]+/g, " ")
        .split(" ")
        .filter(Boolean)
        .map(titleCaseToken)
        .join(" ");
    } else {
      name = "Unknown contact";
    }
  }

  if (name.includes("@")) {
    const local = name.split("@")[0] ?? "";
    name = local
      .replace(/[._+-]+/g, " ")
      .split(" ")
      .filter(Boolean)
      .map(titleCaseToken)
      .join(" ");
  }

  if (!name) name = "Unknown contact";
  const { firstName, lastName } = splitDisplayName(name);
  return { displayName: name, firstName, lastName };
}

export function cleanCompanyName(raw?: string | null, email?: string | null) {
  const name = (raw ?? "").trim();
  if (isBlankCompany(name)) return null;
  if (name.includes("@")) return null;
  const mail = cleanEmail(email);
  if (mail && name.toLowerCase() === mail) return null;
  return name.replace(/\s+/g, " ");
}

export function statusPriority(status: string) {
  const order: Record<string, number> = {
    Retainer: 0,
    "Active Client": 1,
    "One-Off": 2,
    "Bid Sent": 3,
    Reviewing: 4,
    "Warm Lead": 5,
    "On-Hold": 6,
    "Web Down": 7,
    Follow: 8,
    Fallow: 9,
    "Red Flags": 10,
    Ghosted: 11,
    Lost: 12,
  };
  return order[status] ?? 50;
}
