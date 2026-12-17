import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  currentMonthKey,
  isCompletedMonth,
  PENDING_BID_LABEL,
  sumBidOutcomes,
} from "@/lib/bid-outcomes";

describe("bid outcome helpers", () => {
  it("sums historical bid-sent outcomes", () => {
    assert.equal(
      sumBidOutcomes({
        Lost: 2,
        Ghosted: 3,
        "On-Hold": 1,
        "One-Off": 4,
        Retainer: 5,
        "Warm Lead": 6,
        "Bid Sent": 99,
        "Active Client": 10,
      }),
      21,
    );
  });

  it("treats earlier months as completed", () => {
    const now = new Date("2026-03-15T12:00:00.000Z");
    assert.equal(currentMonthKey(now), "2026-03");
    assert.equal(isCompletedMonth("2026-02", now), true);
    assert.equal(isCompletedMonth("2026-03", now), false);
    assert.equal(isCompletedMonth("2026-04", now), false);
  });

  it("keeps pending bid label distinct from Bid Sent", () => {
    assert.equal(PENDING_BID_LABEL, "Pending Bid");
  });
});
