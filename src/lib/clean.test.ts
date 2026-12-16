import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  cleanCompanyDomain,
  cleanCompanyName,
  cleanDisplayName,
  cleanEmail,
  isPersonalDomain,
} from "@/lib/clean";
import { normalizeStatus } from "@/lib/status";
import { splitDisplayName } from "@/lib/utils";

describe("data cleaning", () => {
  it("cleans emails", () => {
    assert.equal(cleanEmail("  A@B.COM "), "a@b.com");
    assert.equal(cleanEmail("nope"), null);
  });

  it("rejects personal domains for company websites", () => {
    assert.equal(isPersonalDomain("gmail.com"), true);
    assert.equal(cleanCompanyDomain("https://www.Acme.co.uk/path"), "acme.co.uk");
    assert.equal(cleanCompanyDomain("gmail.com"), null);
  });

  it("derives display names from email when Unknown", () => {
    const result = cleanDisplayName("Unknown", "jane.doe@acme.com", null);
    assert.equal(result.displayName, "Jane Doe");
    assert.equal(result.firstName, "Jane");
    assert.equal(result.lastName, "Doe");
  });

  it("drops blank / email-as-company names", () => {
    assert.equal(cleanCompanyName("—"), null);
    assert.equal(cleanCompanyName("a@b.com", "a@b.com"), null);
    assert.equal(cleanCompanyName("Acme Pty"), "Acme Pty");
  });

  it("splits display names", () => {
    assert.deepEqual(splitDisplayName("Ada Lovelace"), {
      firstName: "Ada",
      lastName: "Lovelace",
    });
  });

  it("normalizes relationship statuses", () => {
    assert.equal(normalizeStatus("Retainer"), "Retainer");
    assert.equal(normalizeStatus("fallow"), "Fallow");
    assert.equal(normalizeStatus("Made Up"), "Warm Lead");
  });
});
