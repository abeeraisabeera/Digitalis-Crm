import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  clampPassword,
  hashIp,
  isUuid,
  isValidEmail,
  normalizeEmail,
  safeCallbackUrl,
} from "@/lib/security";
import { escapeLikePattern, safeReturnPath } from "@/lib/utils";

describe("security helpers", () => {
  it("validates UUIDs", () => {
    assert.equal(isUuid("f7f5d8c5-7636-4cff-89c3-ee1025ebe802"), true);
    assert.equal(isUuid("not-a-uuid"), false);
    assert.equal(isUuid(""), false);
    assert.equal(isUuid(null), false);
  });

  it("normalizes and validates emails", () => {
    assert.equal(normalizeEmail("  Dev.Carnot@Gmail.com "), "dev.carnot@gmail.com");
    assert.equal(isValidEmail("dev.carnot@gmail.com"), true);
    assert.equal(isValidEmail("bad"), false);
    assert.equal(isValidEmail("a@b"), false);
  });

  it("clamps password length to mitigate bcrypt DoS", () => {
    assert.equal(clampPassword("x".repeat(200)).length, 128);
  });

  it("hashes IPs without storing raw values", () => {
    const a = hashIp("1.2.3.4");
    const b = hashIp("1.2.3.4");
    assert.equal(a, b);
    assert.equal(a.length, 32);
    assert.equal(a.includes("1.2.3.4"), false);
  });

  it("blocks open redirects in callback / return paths", () => {
    assert.equal(safeCallbackUrl("https://evil.com"), "/");
    assert.equal(safeCallbackUrl("//evil.com"), "/");
    assert.equal(safeCallbackUrl("/contacts"), "/contacts");
    assert.equal(safeReturnPath("https://evil.com/phish"), "/contacts");
    assert.equal(safeReturnPath("/contacts?page=2"), "/contacts?page=2");
    assert.equal(safeReturnPath("\\evil"), "/contacts");
  });

  it("escapes LIKE wildcards in search terms", () => {
    assert.equal(escapeLikePattern("100%_off"), "100\\%\\_off");
  });
});
