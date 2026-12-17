import { and, asc, count, desc, eq, gte, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { companies, contacts } from "@/db/schema";
import {
  BID_OUTCOME_STATUSES,
  BID_OUTCOME_STATUS_SET,
  currentMonthKey,
  isCompletedMonth,
  PENDING_BID_LABEL,
  PENDING_BID_SOURCE_STATUS,
  sumBidOutcomes,
} from "@/lib/bid-outcomes";

export function formatMonthLabel(month: string) {
  if (!/^\d{4}-\d{2}$/.test(month)) return month;
  const [y, m] = month.split("-");
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, 1));
  return date.toLocaleString("en-AU", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatPeriodLabel(year: number, month?: number | null) {
  if (!month) return String(year);
  return formatMonthLabel(`${year}-${String(month).padStart(2, "0")}`);
}

function periodBounds(year: number, month?: number | null) {
  if (month && month >= 1 && month <= 12) {
    const start = `${year}-${String(month).padStart(2, "0")}-01`;
    const endMonth = month === 12 ? 1 : month + 1;
    const endYear = month === 12 ? year + 1 : year;
    const end = `${endYear}-${String(endMonth).padStart(2, "0")}-01`;
    return { start, end };
  }
  return {
    start: `${year}-01-01`,
    end: `${year + 1}-01-01`,
  };
}

export type PeriodBasis = "contact" | "interaction";

export async function getAvailablePeriodYears(organizationId: string) {
  const rows = await db
    .select({
      year: sql<string>`to_char(date_trunc('year', ${contacts.firstContactDate}), 'YYYY')`,
    })
    .from(contacts)
    .where(
      and(
        eq(contacts.organizationId, organizationId),
        isNull(contacts.archivedAt),
        isNotNull(contacts.firstContactDate),
      ),
    )
    .groupBy(sql`date_trunc('year', ${contacts.firstContactDate})`)
    .orderBy(sql`date_trunc('year', ${contacts.firstContactDate}) desc`);

  const interactionYears = await db
    .select({
      year: sql<string>`to_char(date_trunc('year', ${contacts.lastInteractionAt}), 'YYYY')`,
    })
    .from(contacts)
    .where(
      and(
        eq(contacts.organizationId, organizationId),
        isNull(contacts.archivedAt),
        isNotNull(contacts.lastInteractionAt),
      ),
    )
    .groupBy(sql`date_trunc('year', ${contacts.lastInteractionAt})`)
    .orderBy(sql`date_trunc('year', ${contacts.lastInteractionAt}) desc`);

  const years = Array.from(
    new Set(
      [...rows, ...interactionYears]
        .map((row) => Number(row.year))
        .filter((year) => Number.isFinite(year)),
    ),
  ).sort((a, b) => b - a);

  return years;
}

export async function getContactsForPeriod(
  organizationId: string,
  options: {
    year: number;
    month?: number | null;
    basis?: PeriodBasis;
  },
) {
  const basis = options.basis ?? "contact";
  const { start, end } = periodBounds(options.year, options.month);
  const baseWhere = and(
    eq(contacts.organizationId, organizationId),
    isNull(contacts.archivedAt),
  );

  const dateColumn =
    basis === "interaction" ? contacts.lastInteractionAt : contacts.firstContactDate;

  const rows = await db
    .select({
      id: contacts.id,
      displayName: contacts.displayName,
      email: contacts.email,
      relationshipStatus: contacts.relationshipStatus,
      firstContactDate: contacts.firstContactDate,
      lastInteractionAt: contacts.lastInteractionAt,
      companyName: companies.name,
      companyDomain: companies.domain,
    })
    .from(contacts)
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .where(
      and(
        baseWhere,
        isNotNull(dateColumn),
        // Compare date / timestamptz via cast for consistent month windows
        basis === "contact"
          ? and(
              gte(contacts.firstContactDate, start),
              lt(contacts.firstContactDate, end),
            )
          : and(
              gte(contacts.lastInteractionAt, new Date(`${start}T00:00:00.000Z`)),
              lt(contacts.lastInteractionAt, new Date(`${end}T00:00:00.000Z`)),
            ),
      ),
    )
    .orderBy(
      basis === "contact"
        ? asc(contacts.firstContactDate)
        : desc(contacts.lastInteractionAt),
      asc(contacts.displayName),
    );

  const statusBreakdown = await db
    .select({
      status: contacts.relationshipStatus,
      value: count(),
    })
    .from(contacts)
    .where(
      and(
        baseWhere,
        isNotNull(dateColumn),
        basis === "contact"
          ? and(
              gte(contacts.firstContactDate, start),
              lt(contacts.firstContactDate, end),
            )
          : and(
              gte(contacts.lastInteractionAt, new Date(`${start}T00:00:00.000Z`)),
              lt(contacts.lastInteractionAt, new Date(`${end}T00:00:00.000Z`)),
            ),
      ),
    )
    .groupBy(contacts.relationshipStatus)
    .orderBy(desc(count()));

  const counts: Record<string, number> = {};
  for (const row of statusBreakdown) {
    counts[row.status] = Number(row.value);
  }

  const periodKey =
    options.month && options.month >= 1 && options.month <= 12
      ? `${options.year}-${String(options.month).padStart(2, "0")}`
      : null;
  const completed =
    periodKey != null ? isCompletedMonth(periodKey) : options.year < new Date().getUTCFullYear();
  const historicalBidSent = sumBidOutcomes(counts);
  const pendingBids = Number(counts[PENDING_BID_SOURCE_STATUS] ?? 0);

  return {
    rows,
    total: rows.length,
    statusBreakdown: statusBreakdown.map((row) => ({
      status: row.status,
      value: Number(row.value),
    })),
    historicalBidSent,
    pendingBids,
    isCompletedPeriod: completed,
    label: formatPeriodLabel(options.year, options.month),
    basis,
    year: options.year,
    month: options.month ?? null,
  };
}

export async function getOutreachAnalytics(organizationId: string) {
  const baseWhere = and(
    eq(contacts.organizationId, organizationId),
    isNull(contacts.archivedAt),
  );

  const [totals] = await db
    .select({
      totalContacts: count(),
      withOutreach: sql<number>`count(*) filter (where ${contacts.firstContactDate} is not null)`,
      withoutOutreach: sql<number>`count(*) filter (where ${contacts.firstContactDate} is null)`,
    })
    .from(contacts)
    .where(baseWhere);

  const monthlyVolume = await db
    .select({
      month: sql<string>`to_char(date_trunc('month', ${contacts.firstContactDate}), 'YYYY-MM')`,
      value: count(),
    })
    .from(contacts)
    .where(and(baseWhere, isNotNull(contacts.firstContactDate)))
    .groupBy(sql`date_trunc('month', ${contacts.firstContactDate})`)
    .orderBy(sql`date_trunc('month', ${contacts.firstContactDate})`);

  const monthlyByStatus = await db
    .select({
      month: sql<string>`to_char(date_trunc('month', ${contacts.firstContactDate}), 'YYYY-MM')`,
      status: contacts.relationshipStatus,
      value: count(),
    })
    .from(contacts)
    .where(and(baseWhere, isNotNull(contacts.firstContactDate)))
    .groupBy(
      sql`date_trunc('month', ${contacts.firstContactDate})`,
      contacts.relationshipStatus,
    )
    .orderBy(sql`date_trunc('month', ${contacts.firstContactDate})`);

  const outcomeByStatus = await db
    .select({
      status: contacts.relationshipStatus,
      value: count(),
    })
    .from(contacts)
    .where(and(baseWhere, isNotNull(contacts.firstContactDate)))
    .groupBy(contacts.relationshipStatus)
    .orderBy(desc(count()));

  const monthKeys = Array.from(
    new Set(monthlyByStatus.map((row) => row.month)),
  ).sort();

  const activeMonth = currentMonthKey();

  const otherStatuses = Array.from(
    new Set(
      monthlyByStatus
        .map((row) => row.status)
        .filter(
          (status) =>
            status !== PENDING_BID_SOURCE_STATUS &&
            !BID_OUTCOME_STATUS_SET.has(status),
        ),
    ),
  ).sort();

  // Bid-outcome breakdown first, then pending bids, then other relationship statuses
  const statuses = [
    ...BID_OUTCOME_STATUSES,
    PENDING_BID_LABEL,
    ...otherStatuses,
  ];

  const stackedByMonth = monthKeys.map((month) => {
    const counts: Record<string, number> = {};
    for (const row of monthlyByStatus) {
      if (row.month === month) {
        counts[row.status] = Number(row.value);
      }
    }

    const point: Record<string, string | number> = {
      month,
      historicalBidSent: sumBidOutcomes(counts),
      pendingBids: Number(counts[PENDING_BID_SOURCE_STATUS] ?? 0),
      isCurrentMonth: month === activeMonth ? 1 : 0,
    };

    for (const status of statuses) {
      point[status] = 0;
    }

    for (const status of BID_OUTCOME_STATUSES) {
      point[status] = Number(counts[status] ?? 0);
    }

    // Current Bid Sent stays as pending — never folded into Ghosted/outcomes early
    point[PENDING_BID_LABEL] = Number(counts[PENDING_BID_SOURCE_STATUS] ?? 0);

    for (const status of otherStatuses) {
      point[status] = Number(counts[status] ?? 0);
    }

    return point;
  });

  const historicalBidSentByMonth = stackedByMonth.map((row) => ({
    month: String(row.month),
    label: formatMonthLabel(String(row.month)),
    historicalBidSent: Number(row.historicalBidSent),
    pendingBids: Number(row.pendingBids),
    isCurrentMonth: Number(row.isCurrentMonth) === 1,
  }));

  return {
    totals: {
      totalContacts: Number(totals?.totalContacts ?? 0),
      withOutreach: Number(totals?.withOutreach ?? 0),
      withoutOutreach: Number(totals?.withoutOutreach ?? 0),
    },
    monthlyVolume: monthlyVolume.map((row) => ({
      month: row.month,
      value: Number(row.value),
      label: formatMonthLabel(row.month),
    })),
    stackedByMonth: stackedByMonth.map((row) => ({
      ...row,
      label: formatMonthLabel(String(row.month)),
    })),
    statuses,
    historicalBidSentByMonth,
    outcomeByStatus: outcomeByStatus.map((row) => ({
      status: row.status,
      value: Number(row.value),
    })),
  };
}
