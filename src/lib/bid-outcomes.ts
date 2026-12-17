/** Statuses that represent completed bid outcomes for historical monthly reporting. */
export const BID_OUTCOME_STATUSES = [
  "Retainer",
  "One-Off",
  "Warm Lead",
  "On-Hold",
  "Ghosted",
  "Lost",
] as const;

export type BidOutcomeStatus = (typeof BID_OUTCOME_STATUSES)[number];

export const BID_OUTCOME_STATUS_SET = new Set<string>(BID_OUTCOME_STATUSES);

/** Active / awaiting-response bids (current month). */
export const PENDING_BID_LABEL = "Pending Bid";
export const PENDING_BID_SOURCE_STATUS = "Bid Sent";

export function currentMonthKey(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function isCompletedMonth(month: string, now = new Date()) {
  return month < currentMonthKey(now);
}

export function sumBidOutcomes(counts: Record<string, number>) {
  return BID_OUTCOME_STATUSES.reduce(
    (total, status) => total + Number(counts[status] ?? 0),
    0,
  );
}
