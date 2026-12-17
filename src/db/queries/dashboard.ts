import { and, asc, count, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { addresses, companies, contacts, interactions } from "@/db/schema";

export async function getDashboardStats(organizationId: string) {
  const [totals] = await db
    .select({
      contacts: count(),
      retainer: sql<number>`count(*) filter (where ${contacts.relationshipStatus} = 'Retainer')`,
      active: sql<number>`count(*) filter (where ${contacts.relationshipStatus} = 'Active Client')`,
      fallow: sql<number>`count(*) filter (where ${contacts.relationshipStatus} in ('Fallow', 'Follow'))`,
      ghosted: sql<number>`count(*) filter (where ${contacts.relationshipStatus} = 'Ghosted')`,
      reviewing: sql<number>`count(*) filter (where ${contacts.relationshipStatus} in ('Reviewing', 'Warm Lead', 'Bid Sent'))`,
      missingEmail: sql<number>`count(*) filter (where ${contacts.email} is null or ${contacts.email} = '')`,
      missingCompany: sql<number>`count(*) filter (where ${contacts.companyId} is null)`,
      messyNames: sql<number>`count(*) filter (
        where ${contacts.displayName} ilike '%@%'
        or lower(${contacts.displayName}) in ('unknown', 'wordpress', 'unknown contact')
      )`,
    })
    .from(contacts)
    .where(
      and(eq(contacts.organizationId, organizationId), isNull(contacts.archivedAt)),
    );

  const retainerClients = await db
    .select({
      id: contacts.id,
      displayName: contacts.displayName,
      email: contacts.email,
      lastInteractionAt: contacts.lastInteractionAt,
      companyName: companies.name,
    })
    .from(contacts)
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .where(
      and(
        eq(contacts.organizationId, organizationId),
        isNull(contacts.archivedAt),
        eq(contacts.relationshipStatus, "Retainer"),
      ),
    )
    .orderBy(desc(contacts.lastInteractionAt))
    .limit(12);

  const fallowClients = await db
    .select({
      id: contacts.id,
      displayName: contacts.displayName,
      email: contacts.email,
      firstContactDate: contacts.firstContactDate,
      lastInteractionAt: contacts.lastInteractionAt,
      companyName: companies.name,
    })
    .from(contacts)
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .where(
      and(
        eq(contacts.organizationId, organizationId),
        isNull(contacts.archivedAt),
        sql`${contacts.relationshipStatus} in ('Fallow', 'Follow')`,
      ),
    )
    .orderBy(asc(contacts.firstContactDate), desc(contacts.updatedAt))
    .limit(12);

  const [companyCount] = await db
    .select({ value: count() })
    .from(companies)
    .where(
      and(eq(companies.organizationId, organizationId), isNull(companies.archivedAt)),
    );

  const [addressGaps] = await db
    .select({ value: count() })
    .from(addresses)
    .where(
      and(
        eq(addresses.organizationId, organizationId),
        eq(addresses.verificationStatus, "missing"),
      ),
    );

  const statusBreakdown = await db
    .select({
      status: contacts.relationshipStatus,
      value: count(),
    })
    .from(contacts)
    .where(
      and(eq(contacts.organizationId, organizationId), isNull(contacts.archivedAt)),
    )
    .groupBy(contacts.relationshipStatus)
    .orderBy(desc(count()));

  const recentContacts = await db
    .select({
      id: contacts.id,
      displayName: contacts.displayName,
      email: contacts.email,
      relationshipStatus: contacts.relationshipStatus,
      lastInteractionAt: contacts.lastInteractionAt,
      companyName: companies.name,
    })
    .from(contacts)
    .leftJoin(companies, eq(contacts.companyId, companies.id))
    .where(
      and(eq(contacts.organizationId, organizationId), isNull(contacts.archivedAt)),
    )
    .orderBy(desc(contacts.updatedAt))
    .limit(8);

  const recentInteractions = await db
    .select({
      id: interactions.id,
      interactionType: interactions.interactionType,
      subject: interactions.subject,
      occurredAt: interactions.occurredAt,
      contactName: contacts.displayName,
    })
    .from(interactions)
    .leftJoin(contacts, eq(interactions.contactId, contacts.id))
    .where(eq(interactions.organizationId, organizationId))
    .orderBy(desc(interactions.occurredAt))
    .limit(6);

  return {
    totals: {
      contacts: Number(totals?.contacts ?? 0),
      companies: Number(companyCount?.value ?? 0),
      retainer: Number(totals?.retainer ?? 0),
      active: Number(totals?.active ?? 0),
      fallow: Number(totals?.fallow ?? 0),
      ghosted: Number(totals?.ghosted ?? 0),
      reviewing: Number(totals?.reviewing ?? 0),
      missingEmail: Number(totals?.missingEmail ?? 0),
      missingCompany: Number(totals?.missingCompany ?? 0),
      addressGaps: Number(addressGaps?.value ?? 0),
      messyNames: Number(totals?.messyNames ?? 0),
    },
    statusBreakdown: statusBreakdown.map((row) => ({
      status: row.status,
      value: Number(row.value),
    })),
    retainerClients,
    fallowClients,
    recentContacts,
    recentInteractions,
  };
}
