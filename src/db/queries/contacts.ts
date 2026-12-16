import { and, asc, count, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  addresses,
  clientNotes,
  companies,
  contacts,
  interactions,
} from "@/db/schema";
import { escapeLikePattern } from "@/lib/utils";

export type ContactSort =
  | "priority"
  | "recent"
  | "oldest"
  | "outreach-recent"
  | "outreach-oldest"
  | "name";

export type ContactListParams = {
  organizationId: string;
  q?: string;
  status?: string;
  sort?: ContactSort;
  page?: number;
  pageSize?: number;
};

function contactOrderBy(sort: ContactSort) {
  switch (sort) {
    case "recent":
      // Most recent interaction first; missing dates sink to the bottom
      return [
        sql`${contacts.lastInteractionAt} desc nulls last`,
        asc(contacts.displayName),
      ];
    case "oldest":
      // Least recent / never contacted first
      return [
        sql`${contacts.lastInteractionAt} asc nulls first`,
        asc(contacts.displayName),
      ];
    case "outreach-recent":
      return [
        sql`${contacts.firstContactDate} desc nulls last`,
        asc(contacts.displayName),
      ];
    case "outreach-oldest":
      return [
        sql`${contacts.firstContactDate} asc nulls first`,
        asc(contacts.displayName),
      ];
    case "name":
      return [asc(contacts.displayName)];
    case "priority":
    default:
      return [
        sql`case
          when ${contacts.relationshipStatus} = 'Retainer' then 0
          when ${contacts.relationshipStatus} = 'Active Client' then 1
          when ${contacts.relationshipStatus} = 'One-Off' then 2
          else 3
        end`,
        asc(contacts.displayName),
      ];
  }
}

export async function listContacts({
  organizationId,
  q,
  status,
  sort = "priority",
  page = 1,
  pageSize = 25,
}: ContactListParams) {
  const filters = [
    eq(contacts.organizationId, organizationId),
    isNull(contacts.archivedAt),
  ];

  if (status && status !== "all") {
    filters.push(eq(contacts.relationshipStatus, status));
  }

  if (q?.trim()) {
    const term = `%${escapeLikePattern(q.trim().slice(0, 100))}%`;
    filters.push(
      or(
        ilike(contacts.displayName, term),
        ilike(contacts.email, term),
        ilike(companies.name, term),
        ilike(companies.domain, term),
      )!,
    );
  }

  const where = and(...filters);
  const offset = (page - 1) * pageSize;

  const rows = await db
    .select({
      id: contacts.id,
      displayName: contacts.displayName,
      email: contacts.email,
      relationshipStatus: contacts.relationshipStatus,
      lastInteractionAt: contacts.lastInteractionAt,
      firstContactDate: contacts.firstContactDate,
      companyId: contacts.companyId,
      companyName: companies.name,
      companyDomain: companies.domain,
      city: sql<string | null>`(
        select a.city from addresses a
        where a.contact_id = ${contacts.id}
        order by a.is_primary desc, a.created_at asc
        limit 1
      )`,
      state: sql<string | null>`(
        select a.state from addresses a
        where a.contact_id = ${contacts.id}
        order by a.is_primary desc, a.created_at asc
        limit 1
      )`,
    })
    .from(contacts)
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .where(where)
    .orderBy(...contactOrderBy(sort))
    .limit(pageSize)
    .offset(offset);

  const [total] = await db
    .select({ value: count() })
    .from(contacts)
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .where(where);

  return {
    rows,
    total: Number(total?.value ?? 0),
    page,
    pageSize,
  };
}

export async function getContactById(organizationId: string, contactId: string) {
  const [contact] = await db
    .select({
      id: contacts.id,
      displayName: contacts.displayName,
      firstName: contacts.firstName,
      lastName: contacts.lastName,
      email: contacts.email,
      phone: contacts.phone,
      jobTitle: contacts.jobTitle,
      relationshipStatus: contacts.relationshipStatus,
      firstContactDate: contacts.firstContactDate,
      lastInteractionAt: contacts.lastInteractionAt,
      source: contacts.source,
      createdAt: contacts.createdAt,
      updatedAt: contacts.updatedAt,
      companyId: contacts.companyId,
      companyName: companies.name,
      companyDomain: companies.domain,
      companyWebsite: companies.website,
      companyCountry: companies.country,
    })
    .from(contacts)
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .where(
      and(
        eq(contacts.organizationId, organizationId),
        eq(contacts.id, contactId),
        isNull(contacts.archivedAt),
      ),
    )
    .limit(1);

  if (!contact) return null;

  const contactAddresses = await db
    .select()
    .from(addresses)
    .where(
      and(
        eq(addresses.organizationId, organizationId),
        eq(addresses.contactId, contactId),
      ),
    )
    .orderBy(desc(addresses.isPrimary), asc(addresses.createdAt));

  const contactInteractions = await db
    .select()
    .from(interactions)
    .where(
      and(
        eq(interactions.organizationId, organizationId),
        eq(interactions.contactId, contactId),
      ),
    )
    .orderBy(desc(interactions.occurredAt))
    .limit(50);

  const notes = await db
    .select()
    .from(clientNotes)
    .where(
      and(
        eq(clientNotes.organizationId, organizationId),
        eq(clientNotes.contactId, contactId),
      ),
    )
    .orderBy(desc(clientNotes.createdAt));

  return {
    ...contact,
    addresses: contactAddresses,
    interactions: contactInteractions,
    notes,
  };
}
