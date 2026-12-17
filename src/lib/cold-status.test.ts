import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeColdStatus } from "@/lib/cold-status";

describe("cold status normalization", () => {
  it("maps spreadsheet variants to canonical statuses", () => {
    assert.equal(normalizeColdStatus("GHOSTED"), "Ghosted");
    assert.equal(normalizeColdStatus("invite sent"), "Invite Sent");
    assert.equal(normalizeColdStatus("ON-HOLD"), "On-Hold");
    assert.equal(normalizeColdStatus("not interested"), "Unengaged");
    assert.equal(normalizeColdStatus("RETAINER"), "Retainer");
    assert.equal(normalizeColdStatus("weird"), "Unengaged");
  });
});
