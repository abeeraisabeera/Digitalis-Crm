/**
 * Import Cold Outreach sheet into cold_prospects (isolated from Client Book).
 * Usage: pnpm db:seed:cold [--force]
 */
import { existsSync } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import * as XLSX from "xlsx";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/db/schema";
import {
  coldProspectNotes,
  coldProspects,
  organizations,
  users,
} from "../src/db/schema";
import { cleanCompanyDomain, cleanEmail } from "../src/lib/clean";
import { normalizeColdStatus } from "../src/lib/cold-status";
import { normalizeDomain } from "../src/lib/utils";

const connectionString =
  process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const sql = neon(connectionString);
const db = drizzle(sql, { schema });

type ColdRow = Record<string, unknown>;

function chunk<T>(items: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function cell(row: ColdRow, ...keys: string[]) {
  for (const key of keys) {
    const found = Object.keys(row).find(
      (k) => k.trim().toLowerCase() === key.toLowerCase(),
    );
    if (found != null && row[found] != null && String(row[found]).trim() !== "") {
      return String(row[found]).trim();
    }
  }
  return "";
}

function excelDateToJs(value: unknown): Date | null {
  if (value == null || value === "") return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "number" && Number.isFinite(value)) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) return null;
    return new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d, 12));
  }
  const asString = String(value).trim();
  const dmy = asString.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) {
    return new Date(Date.UTC(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]), 12));
  }
  const ms = Date.parse(asString);
  if (!Number.isNaN(ms)) return new Date(ms);
  return null;
}

function parseAddress(raw: string) {
  const value = raw.trim();
  if (!value) {
    return { city: null, state: null, country: null, rawAddress: null };
  }

  // Often just a state code like NSW
  if (/^[A-Z]{2,3}$/i.test(value)) {
    return { city: null, state: value.toUpperCase(), country: "Australia", rawAddress: value };
  }

  const parts = value.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 3) {
    return {
      city: parts[0] || null,
      state: parts[1] || null,
      country: parts[parts.length - 1] || null,
      rawAddress: value,
    };
  }
  if (parts.length === 2) {
    return {
      city: parts[0] || null,
      state: parts[1] || null,
      country: null,
      rawAddress: value,
    };
  }
  return { city: null, state: value, country: null, rawAddress: value };
}

function findColdSheetName(names: string[]) {
  const match = names.find((name) =>
    name.toLowerCase().includes("cold outreach"),
  );
  return match ?? names.find((name) => name.toLowerCase().includes("cold"));
}

async function main() {
  const xlsxPath = path.resolve(process.cwd(), "data", "CRM_Outreach_System.xlsx");
  if (!existsSync(xlsxPath)) {
    throw new Error(`Missing ${xlsxPath}`);
  }

  const [org] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.slug, "digitalis"))
    .limit(1);
  if (!org) throw new Error('Organization "digitalis" not found. Run pnpm db:seed first.');

  const ownerEmail = (
    process.env.SEED_OWNER_EMAIL ?? "owner@digitalis.local"
  ).toLowerCase();
  const [owner] = await db
    .select()
    .from(users)
    .where(eq(users.email, ownerEmail))
    .limit(1);

  const force = process.argv.includes("--force");
  const existing = await db
    .select({ id: coldProspects.id })
    .from(coldProspects)
    .where(
      and(
        eq(coldProspects.organizationId, org.id),
        isNull(coldProspects.archivedAt),
      ),
    )
    .limit(1);

  if (existing.length > 0 && !force) {
    console.log(
      "Cold Pipeline already has prospects. Re-run with --force to wipe and re-import.",
    );
    return;
  }

  if (force) {
    console.log("Force mode: clearing Cold Pipeline records…");
    const ids = await db
      .select({ id: coldProspects.id })
      .from(coldProspects)
      .where(eq(coldProspects.organizationId, org.id));
    for (const part of chunk(
      ids.map((r) => r.id),
      100,
    )) {
      if (part.length) {
        await db
          .delete(coldProspectNotes)
          .where(inArray(coldProspectNotes.coldProspectId, part));
        await db.delete(coldProspects).where(inArray(coldProspects.id, part));
      }
    }
  }

  console.log("Reading workbook…");
  const workbook = XLSX.readFile(xlsxPath, { cellDates: true });
  const sheetName = findColdSheetName(workbook.SheetNames);
  if (!sheetName) {
    throw new Error(
      `Cold Outreach sheet not found. Sheets: ${workbook.SheetNames.join(", ")}`,
    );
  }
  console.log(`Using sheet: ${sheetName}`);

  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<ColdRow>(sheet, {
    defval: "",
    raw: true,
  });

  const prospectValues: (typeof coldProspects.$inferInsert)[] = [];
  const notePairs: { prospectId: string; content: string }[] = [];
  let skipped = 0;

  for (const row of rows) {
    const businessName = cell(row, "Company", "Business Name", "Business");
    const contactName = cell(row, "Client Name", "Contact Name", "Name");
    if (!businessName && !contactName) {
      skipped += 1;
      continue;
    }

    const domainRaw = cell(row, "Domain", "Website");
    const domain = cleanCompanyDomain(domainRaw) ?? normalizeDomain(domainRaw);
    const emailRaw = cell(row, "Email");
    const email = cleanEmail(emailRaw) ?? (emailRaw || null);
    const linkedinUrl = cell(row, "Linkedin", "LinkedIn", "LinkedIn URL") || null;
    const status = normalizeColdStatus(
      cell(row, "Relationship Status", "Status", "Outreach Status"),
    );
    const industry = cell(row, "Business Type", "Industry") || null;
    const businessDetails = cell(row, "Details", "Business Details") || null;
    const notes = cell(row, "Notes", "Note") || null;
    const addressRaw = cell(row, "Address", "Location");
    const address = parseAddress(addressRaw);

    const dateCell =
      row[
        Object.keys(row).find((k) =>
          ["contact date", "last contacted", "last contact"].includes(
            k.trim().toLowerCase(),
          ),
        ) ?? ""
      ];
    const lastContactedAt = excelDateToJs(dateCell);

    const id = randomUUID();
    prospectValues.push({
      id,
      organizationId: org.id,
      businessName: businessName || contactName,
      contactName: contactName || null,
      domain,
      website: domain ? `https://${domain}` : null,
      email,
      linkedinUrl,
      industry,
      businessDetails,
      city: address.city,
      state: address.state,
      country: address.country,
      rawAddress: address.rawAddress,
      outreachStatus: status,
      lastContactedAt,
      source: "cold_import",
      createdBy: owner?.id ?? null,
    });

    if (notes) {
      notePairs.push({ prospectId: id, content: notes });
    }
  }

  console.log(
    `Prepared ${prospectValues.length} cold prospects (skipped ${skipped} empty rows)`,
  );

  for (const part of chunk(prospectValues, 80)) {
    await db.insert(coldProspects).values(part);
  }

  if (notePairs.length) {
    console.log(`Inserting ${notePairs.length} notes…`);
    for (const part of chunk(notePairs, 80)) {
      await db.insert(coldProspectNotes).values(
        part.map((note) => ({
          organizationId: org.id,
          coldProspectId: note.prospectId,
          content: note.content,
          createdBy: owner?.id ?? null,
        })),
      );
    }
  }

  console.log(
    `Cold Pipeline import complete: ${prospectValues.length} prospects from "${sheetName}"`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
