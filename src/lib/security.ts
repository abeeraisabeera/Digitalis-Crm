import { createHash } from "crypto";
import { safeReturnPath } from "@/lib/utils";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Max failed logins per email (or IP) in the window before temporary lockout. */
export const LOGIN_MAX_FAILURES = 8;
export const LOGIN_WINDOW_MINUTES = 15;

export function isUuid(value: string | null | undefined): value is string {
  return Boolean(value && UUID_RE.test(value));
}

export function normalizeEmail(raw: string) {
  return raw.trim().toLowerCase().slice(0, 254);
}

export function isValidEmail(raw: string) {
  const email = normalizeEmail(raw);
  return email.length > 3 && email.length <= 254 && EMAIL_RE.test(email);
}

export function clampPassword(raw: string) {
  // Prevent absurdly large payloads / DoS via bcrypt
  return raw.slice(0, 128);
}

export function safeCallbackUrl(raw: string | null | undefined) {
  return safeReturnPath(raw, "/");
}

export function hashIp(ip: string | null | undefined) {
  const value = (ip ?? "unknown").trim() || "unknown";
  return createHash("sha256").update(value).digest("hex").slice(0, 32);
}
