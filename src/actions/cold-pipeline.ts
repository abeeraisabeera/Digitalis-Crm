"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import {
  clientNotes,
  coldProspectNotes,
  coldProspects,
  coldOutreachStatuses,
  companies,
  contacts,
  interactions,
} from "@/db/schema";
import { cleanCompanyDomain, cleanEmail } from "@/lib/clean";
import { normalizeColdStatus } from "@/lib/cold-status";
import { requireEditor } from "@/lib/permissions";
import { isUuid } from "@/lib/security";
import { safeReturnPath, splitDisplayName } from "@/lib/utils";

const optionalText = (max: number) =>
  z.string().max(max).optional().or(z.literal(""));

const emailField = z
  .string()
  .max(254)
  .optional()
  .or(z.literal(""))
  .refine(
    (value) => !value || value.trim() === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()),
    "Enter a valid email address",
  );

const prospectSchema = z.object({
  businessName: z.string().trim().min(1, "Business name is required").max(200),
  contactName: optionalText(200),
  email: emailField,
  phone: optionalText(40),
  domain: optionalText(253),
  website: optionalText(500),
  linkedinUrl: optionalText(500),
  industry: optionalText(200),
  businessDetails: optionalText(5000),
  city: optionalText(100),
  state: optionalText(100),
  country: optionalText(100),
  rawAddress: optionalText(500),
  outreachStatus: z.enum(coldOutreachStatuses),
  lastContactedDate: optionalText(10),
  source: optionalText(80),
});

function parseProspectForm(formData: FormData) {
  return prospectSchema.safeParse({
    businessName: formData.get("businessName"),
    contactName: formData.get("contactName") || "",
    email: formData.get("email") || "",
    phone: formData.get("phone") || "",
    domain: formData.get("domain") || "",
    website: formData.get("website") || "",
    linkedinUrl: formData.get("linkedinUrl") || "",
    industry: formData.get("industry") || "",
    businessDetails: formData.get("businessDetails") || "",
    city: formData.get("city") || "",
    state: formData.get("state") || "",
    country: formData.get("country") || "",
    rawAddress: formData.get("rawAddress") || "",
    outreachStatus: formData.get("outreachStatus") || "Invite Sent",
    lastContactedDate: formData.get("lastContactedDate") || "",
    source: formData.get("source") || "manual",
  });
}

function prospectValuesFromParsed(
  parsed: z.infer<typeof prospectSchema>,
  extras: { organizationId?: string; createdBy?: string; source?: string } = {},
) {
  const domain = cleanCompanyDomain(parsed.domain || parsed.website);
  const email = cleanEmail(parsed.email) ?? (parsed.email?.trim() || null);
  return {
    ...extras,
    businessName: parsed.businessName.trim(),
    contactName: parsed.contactName?.trim() || null,
    email,
    phone: parsed.phone?.trim() || null,
    domain,
    website: parsed.website?.trim() || (domain ? `https://${domain}` : null),
    linkedinUrl: parsed.linkedinUrl?.trim() || null,
    industry: parsed.industry?.trim() || null,
    businessDetails: parsed.businessDetails?.trim() || null,
    city: parsed.city?.trim() || null,
    state: parsed.state?.trim() || null,
    country: parsed.country?.trim() || null,
    rawAddress: parsed.rawAddress?.trim() || null,
    outreachStatus: parsed.outreachStatus,
    lastContactedAt: parseDateTimeFromDateInput(parsed.lastContactedDate),
    source: parsed.source?.trim() || extras.source || "manual",
  };
}

function parseDateOnly(raw?: string) {
  const value = raw?.trim();
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return value;
}

function parseDateTimeFromDateInput(raw?: string) {
  const value = parseDateOnly(raw);
  if (!value) return null;
  return new Date(`${value}T12:00:00.000Z`);
}

function assertProspectId(id: string) {
  if (!isUuid(id)) throw new Error("Invalid prospect id");
}

function revalidateCold(prospectId?: string) {
  revalidatePath("/cold-pipeline");
  if (prospectId) revalidatePath(`/cold-pipeline/${prospectId}`);
  revalidatePath("/");
}

export async function createColdProspect(formData: FormData) {
  const session = await requireEditor();
  const orgId = session.user.organizationId!;

  const parsed = parseProspectForm(formData);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid prospect");
  }

  const values = prospectValuesFromParsed(parsed.data, {
    source: "manual",
  });

  const [created] = await db
    .insert(coldProspects)
    .values({
      ...values,
      organizationId: orgId,
      createdBy: session.user.id,
    })
    .returning();

  revalidateCold(created.id);
  redirect(`/cold-pipeline/${created.id}`);
}

export async function updateColdProspect(prospectId: string, formData: FormData) {
  assertProspectId(prospectId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;

  const parsed = parseProspectForm(formData);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid prospect");
  }

  await db
    .update(coldProspects)
    .set({
      ...prospectValuesFromParsed(parsed.data),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(coldProspects.id, prospectId),
        eq(coldProspects.organizationId, orgId),
        isNull(coldProspects.archivedAt),
      ),
    );

  revalidateCold(prospectId);
  const returnTo = safeReturnPath(
    String(formData.get("returnTo") ?? ""),
    `/cold-pipeline/${prospectId}`,
  );
  redirect(returnTo);
}

/** Update without redirect — for modal edit flows. */
export async function updateColdProspectInline(
  prospectId: string,
  formData: FormData,
) {
  assertProspectId(prospectId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;

  const parsed = parseProspectForm(formData);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid prospect" };
  }

  await db
    .update(coldProspects)
    .set({
      ...prospectValuesFromParsed(parsed.data),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(coldProspects.id, prospectId),
        eq(coldProspects.organizationId, orgId),
        isNull(coldProspects.archivedAt),
      ),
    );

  revalidateCold(prospectId);
  return { ok: true as const };
}

export async function updateColdProspectStatus(
  prospectId: string,
  formData: FormData,
) {
  assertProspectId(prospectId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;
  const status = normalizeColdStatus(
    String(formData.get("outreachStatus") ?? ""),
  );

  await db
    .update(coldProspects)
    .set({
      outreachStatus: status,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(coldProspects.id, prospectId),
        eq(coldProspects.organizationId, orgId),
        isNull(coldProspects.archivedAt),
      ),
    );

  revalidateCold(prospectId);
}

export async function addColdProspectNote(
  prospectId: string,
  formData: FormData,
) {
  assertProspectId(prospectId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;
  const content = String(formData.get("content") ?? "").trim().slice(0, 5000);
  if (!content) return;

  const [owned] = await db
    .select({ id: coldProspects.id })
    .from(coldProspects)
    .where(
      and(
        eq(coldProspects.id, prospectId),
        eq(coldProspects.organizationId, orgId),
        isNull(coldProspects.archivedAt),
      ),
    )
    .limit(1);

  if (!owned) throw new Error("Prospect not found");

  await db.insert(coldProspectNotes).values({
    organizationId: orgId,
    coldProspectId: prospectId,
    content,
    createdBy: session.user.id,
  });

  revalidateCold(prospectId);
}

export async function archiveColdProspect(
  prospectId: string,
  formData?: FormData,
) {
  assertProspectId(prospectId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;
  const confirmed =
    !formData || String(formData.get("confirmDelete") ?? "") === "yes";
  if (!confirmed) throw new Error("Delete was not confirmed");

  await db
    .update(coldProspects)
    .set({
      archivedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(coldProspects.id, prospectId),
        eq(coldProspects.organizationId, orgId),
        isNull(coldProspects.archivedAt),
      ),
    );

  revalidateCold(prospectId);

  if (formData?.has("returnTo")) {
    const returnTo = safeReturnPath(
      String(formData.get("returnTo") ?? ""),
      "/cold-pipeline",
    );
    redirect(returnTo);
  }
}

/** Copy cold prospect into Client Book; keep cold row with conversion trace. */
export async function convertColdProspect(prospectId: string) {
  assertProspectId(prospectId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;

  const [prospect] = await db
    .select()
    .from(coldProspects)
    .where(
      and(
        eq(coldProspects.id, prospectId),
        eq(coldProspects.organizationId, orgId),
        isNull(coldProspects.archivedAt),
      ),
    )
    .limit(1);

  if (!prospect) throw new Error("Prospect not found");
  if (prospect.convertedAt || prospect.convertedContactId) {
    throw new Error("Prospect already converted to Client Book");
  }

  const domain = cleanCompanyDomain(prospect.domain || prospect.website);
  const email =
    cleanEmail(prospect.email) ?? (prospect.email?.trim() || null);
  const displayName =
    prospect.contactName?.trim() ||
    prospect.businessName.trim() ||
    "Unknown contact";
  const { firstName, lastName } = splitDisplayName(displayName);
  const crmStatus =
    prospect.outreachStatus === "Retainer" ? "Retainer" : "Warm Lead";

  let companyId: string | null = null;

  if (domain) {
    const [existingCompany] = await db
      .select({ id: companies.id })
      .from(companies)
      .where(
        and(
          eq(companies.organizationId, orgId),
          eq(companies.domain, domain),
          isNull(companies.archivedAt),
        ),
      )
      .limit(1);
    companyId = existingCompany?.id ?? null;
  }

  if (!companyId && prospect.businessName.trim()) {
    const [byName] = await db
      .select({ id: companies.id })
      .from(companies)
      .where(
        and(
          eq(companies.organizationId, orgId),
          eq(companies.name, prospect.businessName.trim()),
          isNull(companies.archivedAt),
        ),
      )
      .limit(1);
    companyId = byName?.id ?? null;
  }

  if (!companyId) {
    const [createdCompany] = await db
      .insert(companies)
      .values({
        organizationId: orgId,
        name: prospect.businessName.trim(),
        domain,
        website: prospect.website || (domain ? `https://${domain}` : null),
        industry: prospect.industry,
        country: prospect.country,
        companyNotes: prospect.businessDetails,
        createdBy: session.user.id,
      })
      .returning();
    companyId = createdCompany.id;
  }

  let contactId: string | null = null;
  if (email) {
    const [existingContact] = await db
      .select({ id: contacts.id })
      .from(contacts)
      .where(
        and(
          eq(contacts.organizationId, orgId),
          eq(contacts.email, email),
          isNull(contacts.archivedAt),
        ),
      )
      .limit(1);
    contactId = existingContact?.id ?? null;
  }

  if (contactId) {
    await db
      .update(contacts)
      .set({
        displayName,
        firstName,
        lastName,
        companyId,
        phone: null,
        relationshipStatus: crmStatus,
        lastInteractionAt: prospect.lastContactedAt ?? new Date(),
        source: "cold_pipeline",
        updatedAt: new Date(),
      })
      .where(eq(contacts.id, contactId));
  } else {
    const [createdContact] = await db
      .insert(contacts)
      .values({
        organizationId: orgId,
        companyId,
        displayName,
        firstName,
        lastName,
        email,
        relationshipStatus: crmStatus,
        firstContactDate: prospect.lastContactedAt
          ? prospect.lastContactedAt.toISOString().slice(0, 10)
          : null,
        lastInteractionAt: prospect.lastContactedAt ?? new Date(),
        source: "cold_pipeline",
        createdBy: session.user.id,
      })
      .returning();
    contactId = createdContact.id;
  }

  const notes = await db
    .select()
    .from(coldProspectNotes)
    .where(
      and(
        eq(coldProspectNotes.coldProspectId, prospectId),
        eq(coldProspectNotes.organizationId, orgId),
      ),
    );

  for (const note of notes) {
    await db.insert(clientNotes).values({
      organizationId: orgId,
      contactId,
      companyId,
      content: note.content,
      createdBy: session.user.id,
    });
  }

  const convertedLabel = new Date().toISOString().slice(0, 10);
  await db.insert(clientNotes).values({
    organizationId: orgId,
    contactId,
    companyId,
    content: `Converted from Cold Pipeline on ${convertedLabel}. Cold prospect id: ${prospectId}`,
    createdBy: session.user.id,
  });

  await db.insert(interactions).values({
    organizationId: orgId,
    contactId,
    companyId,
    interactionType: "Note",
    direction: "Internal",
    subject: "Cold Pipeline conversion",
    description: `Promoted from Cold Pipeline (${prospect.businessName}).`,
    occurredAt: new Date(),
    createdBy: session.user.id,
  });

  await db
    .update(coldProspects)
    .set({
      outreachStatus: "Converted",
      convertedAt: new Date(),
      convertedContactId: contactId,
      convertedCompanyId: companyId,
      updatedAt: new Date(),
    })
    .where(eq(coldProspects.id, prospectId));

  revalidateCold(prospectId);
  revalidatePath(`/contacts/${contactId}`);
  revalidatePath("/contacts");
  revalidatePath("/companies");
  redirect(`/contacts/${contactId}?returnTo=${encodeURIComponent(`/cold-pipeline/${prospectId}`)}`);
}

export async function toggleColdProspectFavorite(prospectId: string) {
  assertProspectId(prospectId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;

  const [row] = await db
    .select({ isFavorite: coldProspects.isFavorite })
    .from(coldProspects)
    .where(
      and(
        eq(coldProspects.id, prospectId),
        eq(coldProspects.organizationId, orgId),
      ),
    )
    .limit(1);

  if (!row) throw new Error("Prospect not found");

  await db
    .update(coldProspects)
    .set({
      isFavorite: !row.isFavorite,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(coldProspects.id, prospectId),
        eq(coldProspects.organizationId, orgId),
      ),
    );

  revalidateCold(prospectId);
}

export async function restoreColdProspect(prospectId: string) {
  assertProspectId(prospectId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;

  await db
    .update(coldProspects)
    .set({
      archivedAt: null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(coldProspects.id, prospectId),
        eq(coldProspects.organizationId, orgId),
      ),
    );

  revalidateCold(prospectId);
}

export async function bulkArchiveColdProspects(formData: FormData) {
  const session = await requireEditor();
  const orgId = session.user.organizationId!;
  const confirmed = String(formData.get("confirmDelete") ?? "") === "yes";
  if (!confirmed) throw new Error("Archive was not confirmed");

  const ids = String(formData.get("ids") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => isUuid(id));

  if (ids.length === 0) return;

  for (const id of ids) {
    await db
      .update(coldProspects)
      .set({ archivedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(coldProspects.id, id),
          eq(coldProspects.organizationId, orgId),
          isNull(coldProspects.archivedAt),
        ),
      );
  }

  revalidateCold();
}

export async function bulkUpdateColdStatus(formData: FormData) {
  const session = await requireEditor();
  const orgId = session.user.organizationId!;
  const status = normalizeColdStatus(String(formData.get("outreachStatus") ?? ""));
  const ids = String(formData.get("ids") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => isUuid(id));

  if (ids.length === 0) return;

  for (const id of ids) {
    await db
      .update(coldProspects)
      .set({ outreachStatus: status, updatedAt: new Date() })
      .where(
        and(
          eq(coldProspects.id, id),
          eq(coldProspects.organizationId, orgId),
          isNull(coldProspects.archivedAt),
        ),
      );
  }

  revalidateCold();
}
