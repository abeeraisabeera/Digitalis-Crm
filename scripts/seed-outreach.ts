import { createHash, randomUUID } from "crypto";
import { existsSync, readFileSync } from "fs";
import path from "path";
import { parse } from "papaparse";
import { hash } from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/db/schema";
import {
  addresses,
  clientNotes,
  companies,
  contacts,
  importBatches,
  importRows,
  memberships,
  organizations,
  users,
} from "../src/db/schema";
import { isBlankCompany, normalizeDomain, splitDisplayName } from "../src/lib/utils";
import { normalizeStatus } from "../src/lib/status";

const connectionString =
  process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const sql = neon(connectionString);
const db = drizzle(sql, { schema });

type OutreachRow = {
  "Client Name"?: string;
  Company?: string;
  Domain?: string;
  Email?: string;
  "Relationship Status"?: string;
  "Last Interaction"?: string;
  Inactivity?: string;
  "Contact Date"?: string;
  City?: string;
  State?: string;
  Country?: string;
  Details?: string;
  Notes?: string;
};

function parseFlexibleDate(raw?: string): Date | null {
  if (!raw?.trim()) return null;
  const value = raw.trim();

  const dmySlash = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmySlash) {
    const [, d, m, y] = dmySlash;
    return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  }

  const parsed = Date.parse(value);
  if (!Number.isNaN(parsed)) return new Date(parsed);

  const loose = value.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/);
  if (loose) {
    const parsedLoose = Date.parse(`${loose[2]} ${loose[1]}, ${loose[3]}`);
    if (!Number.isNaN(parsedLoose)) return new Date(parsedLoose);
  }

  return null;
}

function toDateOnly(date: Date | null) {
  if (!date) return null;
  return date.toISOString().slice(0, 10);
}

function chunk<T>(items: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function main() {
  const csvPath = path.resolve(process.cwd(), "data", "outreach-schedule.csv");

  const ownerEmail = (
    process.env.SEED_OWNER_EMAIL ?? "owner@digitalis.local"
  ).toLowerCase();
  const ownerPassword = process.env.SEED_OWNER_PASSWORD ?? "digitalis2026";
  const ownerName = process.env.SEED_OWNER_NAME ?? "Digitalis Owner";

  let [org] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.slug, "digitalis"))
    .limit(1);

  if (!org) {
    const [created] = await db
      .insert(organizations)
      .values({ name: "Digitalis", slug: "digitalis" })
      .returning();
    org = created;
  }

  let [owner] = await db
    .select()
    .from(users)
    .where(eq(users.email, ownerEmail))
    .limit(1);

  const passwordHash = await hash(ownerPassword, 12);

  if (!owner) {
    const [created] = await db
      .insert(users)
      .values({
        id: randomUUID(),
        name: ownerName,
        email: ownerEmail,
        passwordHash,
      })
      .returning();
    owner = created;
  } else {
    await db
      .update(users)
      .set({ passwordHash, name: ownerName })
      .where(eq(users.id, owner.id));
  }

  const [membership] = await db
    .select()
    .from(memberships)
    .where(eq(memberships.userId, owner.id))
    .limit(1);

  if (!membership) {
    await db.insert(memberships).values({
      organizationId: org.id,
      userId: owner.id,
      role: "owner",
    });
  }

  console.log(`Owner ready: ${ownerEmail}`);

  if (!existsSync(csvPath)) {
    console.log(
      "No data/outreach-schedule.csv found — skipped contact import.\n" +
        "Place an Outreach Schedule CSV at data/outreach-schedule.csv to re-import.\n" +
        `Login: ${ownerEmail} / (SEED_OWNER_PASSWORD)`,
    );
    return;
  }

  const csvText = readFileSync(csvPath, "utf-8");
  const parsed = parse<OutreachRow>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  if (parsed.errors.length) {
    console.warn("CSV parse warnings:", parsed.errors.slice(0, 5));
  }

  const rows = parsed.data.filter((row) => (row["Client Name"] ?? "").trim());
  console.log(`Parsed ${rows.length} outreach rows`);

  const force = process.argv.includes("--force");
  const existingContacts = await db
    .select({ id: contacts.id })
    .from(contacts)
    .where(eq(contacts.organizationId, org.id))
    .limit(1);

  if (existingContacts.length > 0 && !force) {
    console.log(
      `Organization already has contacts. Re-run with --force to wipe and re-import.\nLogin: ${ownerEmail} / (SEED_OWNER_PASSWORD)`,
    );
    return;
  }

  if (force) {
    console.log("Force mode: clearing existing Digitalis CRM records…");
    const contactIds = await db
      .select({ id: contacts.id })
      .from(contacts)
      .where(eq(contacts.organizationId, org.id));
    const ids = contactIds.map((c) => c.id);

    const batchIds = await db
      .select({ id: importBatches.id })
      .from(importBatches)
      .where(eq(importBatches.organizationId, org.id));

    for (const part of chunk(
      batchIds.map((b) => b.id),
      50,
    )) {
      if (part.length) await db.delete(importRows).where(inArray(importRows.batchId, part));
    }

    await db.delete(importBatches).where(eq(importBatches.organizationId, org.id));
    await db.delete(clientNotes).where(eq(clientNotes.organizationId, org.id));
    await db.delete(addresses).where(eq(addresses.organizationId, org.id));
    if (ids.length) {
      for (const part of chunk(ids, 100)) {
        await db.delete(contacts).where(inArray(contacts.id, part));
      }
    } else {
      await db.delete(contacts).where(eq(contacts.organizationId, org.id));
    }
    await db.delete(companies).where(eq(companies.organizationId, org.id));
  }

  const [batch] = await db
    .insert(importBatches)
    .values({
      organizationId: org.id,
      filename: path.basename(csvPath),
      importType: "initial_outreach_seed",
      status: "processing",
      totalRows: rows.length,
      createdBy: owner.id,
    })
    .returning();

  const companyCache = new Map<string, string>();
  const companyValues: (typeof companies.$inferInsert)[] = [];

  for (const row of rows) {
    const companyName = (row.Company ?? "").trim();
    if (isBlankCompany(companyName)) continue;

    const domain = normalizeDomain(row.Domain);
    const country = (row.Country ?? "").trim() || null;
    const cacheKey = `${companyName.toLowerCase()}::${domain ?? ""}`;
    if (companyCache.has(cacheKey)) continue;

    const id = randomUUID();
    companyCache.set(cacheKey, id);
    companyValues.push({
      id,
      organizationId: org.id,
      name: companyName,
      domain,
      website: domain ? `https://${domain}` : null,
      country,
      createdBy: owner.id,
    });
  }

  console.log(`Inserting ${companyValues.length} companies…`);
  for (const part of chunk(companyValues, 100)) {
    await db.insert(companies).values(part);
  }

  const contactValues: (typeof contacts.$inferInsert)[] = [];
  const addressValues: (typeof addresses.$inferInsert)[] = [];
  const noteValues: (typeof clientNotes.$inferInsert)[] = [];
  const importRowValues: (typeof importRows.$inferInsert)[] = [];

  let inserted = 0;
  let skipped = 0;

  for (const [index, row] of rows.entries()) {
    const displayName = (row["Client Name"] ?? "").trim();
    if (!displayName) {
      skipped += 1;
      continue;
    }

    const companyName = (row.Company ?? "").trim();
    const domain = normalizeDomain(row.Domain);
    const email = (row.Email ?? "").trim() || null;
    const status = normalizeStatus(row["Relationship Status"]);
    const lastInteraction = parseFlexibleDate(row["Last Interaction"]);
    const firstContact = parseFlexibleDate(row["Contact Date"]);
    const city = (row.City ?? "").trim() || null;
    const state = (row.State ?? "").trim() || null;
    const country = (row.Country ?? "").trim() || null;
    const notes = (row.Notes ?? "").trim();
    const details = (row.Details ?? "").trim();

    let companyId: string | null = null;
    if (!isBlankCompany(companyName)) {
      const cacheKey = `${companyName.toLowerCase()}::${domain ?? ""}`;
      companyId = companyCache.get(cacheKey) ?? null;
    }

    const { firstName, lastName } = splitDisplayName(displayName);
    const contactId = randomUUID();

    contactValues.push({
      id: contactId,
      organizationId: org.id,
      companyId,
      displayName,
      firstName,
      lastName,
      email,
      relationshipStatus: status,
      firstContactDate: toDateOnly(firstContact),
      lastInteractionAt: lastInteraction,
      source: "outreach_schedule_import",
      createdBy: owner.id,
    });

    addressValues.push({
      id: randomUUID(),
      organizationId: org.id,
      contactId,
      city,
      state,
      country,
      addressType: "Business",
      verificationStatus: city || state || country ? (city && state ? "partial" : "unverified") : "missing",
      isPrimary: true,
      rawAddress: [city, state, country].filter(Boolean).join(", ") || null,
    });

    if (notes || details) {
      const content = [details && `Details: ${details}`, notes && `Notes: ${notes}`]
        .filter(Boolean)
        .join("\n");
      if (content) {
        noteValues.push({
          id: randomUUID(),
          organizationId: org.id,
          contactId,
          content,
          createdBy: owner.id,
        });
      }
    }

    importRowValues.push({
      id: randomUUID(),
      batchId: batch.id,
      rowNumber: index + 1,
      rawData: row,
      action: "insert",
      contactId,
      processedAt: new Date(),
    });

    inserted += 1;
  }

  console.log(`Inserting ${contactValues.length} contacts…`);
  for (const part of chunk(contactValues, 100)) {
    await db.insert(contacts).values(part);
  }

  console.log(`Inserting ${addressValues.length} addresses…`);
  for (const part of chunk(addressValues, 100)) {
    await db.insert(addresses).values(part);
  }

  if (noteValues.length) {
    console.log(`Inserting ${noteValues.length} notes…`);
    for (const part of chunk(noteValues, 100)) {
      await db.insert(clientNotes).values(part);
    }
  }

  console.log(`Inserting ${importRowValues.length} import row logs…`);
  for (const part of chunk(importRowValues, 50)) {
    await db.insert(importRows).values(part);
  }

  await db
    .update(importBatches)
    .set({
      status: "completed",
      insertedRows: inserted,
      skippedRows: skipped,
      errorRows: 0,
      completedAt: new Date(),
    })
    .where(eq(importBatches.id, batch.id));

  const fingerprint = createHash("sha1")
    .update(csvText)
    .digest("hex")
    .slice(0, 10);

  console.log(
    JSON.stringify(
      {
        organizationId: org.id,
        batchId: batch.id,
        fingerprint,
        inserted,
        skipped,
        companies: companyCache.size,
        login: { email: ownerEmail, password: ownerPassword },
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
