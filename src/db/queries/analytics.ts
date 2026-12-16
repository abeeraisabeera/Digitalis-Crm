import { and, asc, count, desc, eq, gte, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { companies, contacts } from "@/db/schema";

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

  return {
    rows,
    total: rows.length,
    statusBreakdown: statusBreakdown.map((row) => ({
      status: row.status,
      value: Number(row.value),
    })),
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

  const statuses = Array.from(
    new Set(monthlyByStatus.map((row) => row.status)),
  ).sort();

  const monthKeys = Array.from(
    new Set(monthlyByStatus.map((row) => row.month)),
  ).sort();

  const stackedByMonth = monthKeys.map((month) => {
    const point: Record<string, string | number> = { month };
    for (const status of statuses) {
      point[status] = 0;
    }
    for (const row of monthlyByStatus) {
      if (row.month === month) {
        point[row.status] = Number(row.value);
      }
    }
    return point;
  });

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
    outcomeByStatus: outcomeByStatus.map((row) => ({
      status: row.status,
      value: Number(row.value),
    })),
  };
}
