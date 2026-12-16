import { eq } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/db/schema";
import { companies, contacts, organizations } from "../src/db/schema";
import {
  cleanCompanyDomain,
  cleanCompanyName,
  cleanDisplayName,
  cleanEmail,
} from "../src/lib/clean";

const connectionString =
  process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const sql = neon(connectionString);
const db = drizzle(sql, { schema });

function chunk<T>(items: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function main() {
  const [org] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.slug, "digitalis"))
    .limit(1);

  if (!org) throw new Error("Digitalis organization not found");

  const allCompanies = await db
    .select()
    .from(companies)
    .where(eq(companies.organizationId, org.id));

  const allContacts = await db
    .select({
      id: contacts.id,
      displayName: contacts.displayName,
      email: contacts.email,
      companyId: contacts.companyId,
    })
    .from(contacts)
    .where(eq(contacts.organizationId, org.id));

  const companyById = new Map(allCompanies.map((c) => [c.id, c]));

  let contactUpdates = 0;
  let companyUpdates = 0;
  let unlinked = 0;

  for (const contact of allContacts) {
    const company = contact.companyId ? companyById.get(contact.companyId) : null;
    const email = cleanEmail(contact.email);
    const cleanedName = cleanDisplayName(
      contact.displayName,
      email,
      company?.name ?? null,
    );

    let nextCompanyId = contact.companyId;
    if (company) {
      const cleanedCompany = cleanCompanyName(company.name, email);
      if (!cleanedCompany) {
        nextCompanyId = null;
        unlinked += 1;
      }
    }

    const nameChanged = cleanedName.displayName !== contact.displayName;
    const emailChanged = email !== (contact.email ?? null);
    const companyChanged = nextCompanyId !== contact.companyId;

    if (nameChanged || emailChanged || companyChanged) {
      await db
        .update(contacts)
        .set({
          displayName: cleanedName.displayName,
          firstName: cleanedName.firstName,
          lastName: cleanedName.lastName,
          email,
          companyId: nextCompanyId,
          updatedAt: new Date(),
        })
        .where(eq(contacts.id, contact.id));
      contactUpdates += 1;
    }
  }

  for (const company of allCompanies) {
    const cleanedName = cleanCompanyName(company.name);
    const domain = cleanCompanyDomain(company.domain);
    const website =
      company.website && !cleanCompanyDomain(company.website.replace(/^https?:\/\//, ""))
        ? null
        : company.website;

    const nextName = cleanedName ?? company.name.trim();
    const nextWebsite = website ?? (domain ? `https://${domain}` : null);

    if (
      nextName !== company.name ||
      domain !== (company.domain ?? null) ||
      nextWebsite !== (company.website ?? null)
    ) {
      await db
        .update(companies)
        .set({
          name: nextName,
          domain,
          website: nextWebsite,
          updatedAt: new Date(),
        })
        .where(eq(companies.id, company.id));
      companyUpdates += 1;
    }
  }

  // Archive empty placeholder companies with no remaining contacts
  const remaining = await db
    .select({
      id: contacts.id,
      companyId: contacts.companyId,
    })
    .from(contacts)
    .where(eq(contacts.organizationId, org.id));

  const usedCompanyIds = new Set(
    remaining.map((r) => r.companyId).filter((id): id is string => Boolean(id)),
  );

  let archivedCompanies = 0;
  for (const part of chunk(allCompanies, 50)) {
    for (const company of part) {
      const isPlaceholder =
        !cleanCompanyName(company.name) ||
        Boolean(company.name.includes("@")) ||
        ["—", "-", "_"].includes(company.name.trim());

      if (isPlaceholder && !usedCompanyIds.has(company.id)) {
        await db
          .update(companies)
          .set({ archivedAt: new Date(), updatedAt: new Date() })
          .where(eq(companies.id, company.id));
        archivedCompanies += 1;
      }
    }
  }

  console.log(
    JSON.stringify(
      {
        contactUpdates,
        companyUpdates,
        unlinkedFromFakeCompanies: unlinked,
        archivedCompanies,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
