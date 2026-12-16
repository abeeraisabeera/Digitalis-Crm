import { and, asc, count, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { addresses, companies, contacts } from "@/db/schema";
import { escapeLikePattern } from "@/lib/utils";

export async function listCompanies(
  organizationId: string,
  q?: string,
  page = 1,
  pageSize = 25,
) {
  const filters = [
    eq(companies.organizationId, organizationId),
    isNull(companies.archivedAt),
  ];

  if (q?.trim()) {
    const term = `%${escapeLikePattern(q.trim().slice(0, 100))}%`;
    filters.push(or(ilike(companies.name, term), ilike(companies.domain, term))!);
  }

  const where = and(...filters);
  const offset = (page - 1) * pageSize;

  const rows = await db
    .select({
      id: companies.id,
      name: companies.name,
      domain: companies.domain,
      country: companies.country,
      website: companies.website,
      contactCount: sql<number>`(
        select count(*)::int from contacts c
        where c.company_id = ${companies.id}
          and c.archived_at is null
      )`,
    })
    .from(companies)
    .where(where)
    .orderBy(asc(companies.name))
    .limit(pageSize)
    .offset(offset);

  const [total] = await db
    .select({ value: count() })
    .from(companies)
    .where(where);

  return {
    rows,
    total: Number(total?.value ?? 0),
    page,
    pageSize,
  };
}

export async function getCompanyById(organizationId: string, companyId: string) {
  const [company] = await db
    .select()
    .from(companies)
    .where(
      and(
        eq(companies.organizationId, organizationId),
        eq(companies.id, companyId),
        isNull(companies.archivedAt),
      ),
    )
    .limit(1);

  if (!company) return null;

  const companyContacts = await db
    .select({
      id: contacts.id,
      displayName: contacts.displayName,
      email: contacts.email,
      relationshipStatus: contacts.relationshipStatus,
      lastInteractionAt: contacts.lastInteractionAt,
    })
    .from(contacts)
    .where(
      and(
        eq(contacts.organizationId, organizationId),
        eq(contacts.companyId, companyId),
        isNull(contacts.archivedAt),
      ),
    )
    .orderBy(asc(contacts.displayName));

  const companyAddresses = await db
    .select()
    .from(addresses)
    .where(
      and(
        eq(addresses.organizationId, organizationId),
        eq(addresses.companyId, companyId),
      ),
    );

  return {
    ...company,
    contacts: companyContacts,
    addresses: companyAddresses,
  };
}
