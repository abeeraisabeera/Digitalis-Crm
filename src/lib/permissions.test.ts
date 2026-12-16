import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canEdit, canManage, isViewer } from "@/lib/rbac";

describe("RBAC helpers", () => {
  it("allows edit for owner/admin/editor only", () => {
    assert.equal(canEdit("owner"), true);
    assert.equal(canEdit("admin"), true);
    assert.equal(canEdit("editor"), true);
    assert.equal(canEdit("viewer"), false);
    assert.equal(canEdit(undefined), false);
    assert.equal(canEdit("hacker"), false);
  });

  it("allows manage for owner/admin only", () => {
    assert.equal(canManage("owner"), true);
    assert.equal(canManage("admin"), true);
    assert.equal(canManage("editor"), false);
    assert.equal(canManage("viewer"), false);
  });

  it("detects viewer role", () => {
    assert.equal(isViewer("viewer"), true);
    assert.equal(isViewer(null), true);
    assert.equal(isViewer("owner"), false);
  });
});
