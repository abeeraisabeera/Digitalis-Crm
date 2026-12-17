import { and, asc, count, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { coldProspectNotes, coldProspects } from "@/db/schema";
import { coldOutreachStatuses } from "@/db/schema";
import { escapeLikePattern } from "@/lib/utils";

export type ColdListParams = {
  organizationId: string;
  q?: string;
  status?: string;
  favoritesOnly?: boolean;
  showArchived?: boolean;
  page?: number;
  pageSize?: number;
};

export async function getColdPipelineStats(organizationId: string) {
  const base = and(
    eq(coldProspects.organizationId, organizationId),
    isNull(coldProspects.archivedAt),
  );

  const [totals] = await db
    .select({
      total: count(),
      converted: sql<number>`count(*) filter (where ${coldProspects.convertedAt} is not null)`,
    })
    .from(coldProspects)
    .where(base);

  const byStatus = await db
    .select({
      status: coldProspects.outreachStatus,
      value: count(),
    })
    .from(coldProspects)
    .where(base)
    .groupBy(coldProspects.outreachStatus);

  const statusMap = Object.fromEntries(
    coldOutreachStatuses.map((status) => [status, 0]),
  ) as Record<string, number>;

  for (const row of byStatus) {
    statusMap[row.status] = Number(row.value);
  }

  return {
    total: Number(totals?.total ?? 0),
    converted: Number(totals?.converted ?? 0),
    byStatus: statusMap,
    statusBreakdown: byStatus
      .map((row) => ({ status: row.status, value: Number(row.value) }))
      .sort((a, b) => b.value - a.value),
  };
}

export async function listColdProspects({
  organizationId,
  q,
  status,
  favoritesOnly = false,
  showArchived = false,
  page = 1,
  pageSize = 30,
}: ColdListParams) {
  const filters = [eq(coldProspects.organizationId, organizationId)];

  if (showArchived) {
    filters.push(sql`${coldProspects.archivedAt} is not null`);
  } else {
    filters.push(isNull(coldProspects.archivedAt));
  }

  if (favoritesOnly) {
    filters.push(eq(coldProspects.isFavorite, true));
  }

  if (status && status !== "all") {
    filters.push(eq(coldProspects.outreachStatus, status));
  }

  if (q?.trim()) {
    const term = `%${escapeLikePattern(q.trim().slice(0, 100))}%`;
    filters.push(
      or(
        ilike(coldProspects.businessName, term),
        ilike(coldProspects.contactName, term),
        ilike(coldProspects.email, term),
        ilike(coldProspects.domain, term),
        ilike(coldProspects.industry, term),
      )!,
    );
  }

  const where = and(...filters);
  const offset = (page - 1) * pageSize;

  const rows = await db
    .select({
      id: coldProspects.id,
      businessName: coldProspects.businessName,
      contactName: coldProspects.contactName,
      email: coldProspects.email,
      phone: coldProspects.phone,
      domain: coldProspects.domain,
      website: coldProspects.website,
      linkedinUrl: coldProspects.linkedinUrl,
      industry: coldProspects.industry,
      businessDetails: coldProspects.businessDetails,
      outreachStatus: coldProspects.outreachStatus,
      lastContactedAt: coldProspects.lastContactedAt,
      city: coldProspects.city,
      state: coldProspects.state,
      country: coldProspects.country,
      rawAddress: coldProspects.rawAddress,
      source: coldProspects.source,
      isFavorite: coldProspects.isFavorite,
      archivedAt: coldProspects.archivedAt,
      convertedAt: coldProspects.convertedAt,
      convertedContactId: coldProspects.convertedContactId,
    })
    .from(coldProspects)
    .where(where)
    .orderBy(
      sql`case
        when ${coldProspects.outreachStatus} = 'Retainer' then 0
        when ${coldProspects.outreachStatus} = 'Converted' then 1
        when ${coldProspects.outreachStatus} = 'Connected' then 2
        when ${coldProspects.outreachStatus} = 'Invite Sent' then 3
        else 4
      end`,
      asc(coldProspects.businessName),
    )
    .limit(pageSize)
    .offset(offset);

  const [total] = await db
    .select({ value: count() })
    .from(coldProspects)
    .where(where);

  return {
    rows,
    total: Number(total?.value ?? 0),
    page,
    pageSize,
  };
}

export async function getColdProspectById(
  organizationId: string,
  prospectId: string,
) {
  const [prospect] = await db
    .select()
    .from(coldProspects)
    .where(
      and(
        eq(coldProspects.id, prospectId),
        eq(coldProspects.organizationId, organizationId),
      ),
    )
    .limit(1);

  if (!prospect) return null;

  const notes = await db
    .select()
    .from(coldProspectNotes)
    .where(
      and(
        eq(coldProspectNotes.coldProspectId, prospectId),
        eq(coldProspectNotes.organizationId, organizationId),
      ),
    )
    .orderBy(desc(coldProspectNotes.createdAt));

  return { ...prospect, notes };
}
