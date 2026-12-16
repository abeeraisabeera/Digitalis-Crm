"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import {
  addresses,
  clientNotes,
  companies,
  contacts,
  interactions,
  relationshipStatuses,
} from "@/db/schema";
import { cleanCompanyDomain, cleanEmail } from "@/lib/clean";
import { requireEditor } from "@/lib/permissions";
import { isUuid } from "@/lib/security";
import { statusSelectOptions } from "@/lib/status-options";
import { safeReturnPath, splitDisplayName } from "@/lib/utils";

const optionalText = (max: number) =>
  z.string().max(max).optional().or(z.literal(""));

const contactSchema = z.object({
  displayName: z.string().trim().min(1, "Name is required").max(200),
  email: optionalText(254),
  phone: optionalText(40),
  jobTitle: optionalText(120),
  companyId: z.string().uuid().optional().or(z.literal("")),
  companyName: optionalText(200),
  domain: optionalText(253),
  relationshipStatus: z.enum(relationshipStatuses),
  outreachDate: optionalText(10),
  lastInteractionDate: optionalText(10),
  addressId: z.string().uuid().optional().or(z.literal("")),
  addressLine1: optionalText(200),
  city: optionalText(100),
  state: optionalText(100),
  postcode: optionalText(20),
  country: optionalText(100),
});

function parseDateOnly(raw?: string) {
  const value = raw?.trim();
  if (!value) return null;
  // HTML date input returns YYYY-MM-DD
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  return value;
}

function parseDateTimeFromDateInput(raw?: string) {
  const value = parseDateOnly(raw);
  if (!value) return null;
  return new Date(`${value}T12:00:00.000Z`);
}

function assertContactId(contactId: string) {
  if (!isUuid(contactId)) {
    throw new Error("Invalid contact id");
  }
}

function revalidateContact(contactId: string, companyId?: string | null) {
  revalidatePath(`/contacts/${contactId}`);
  revalidatePath("/contacts");
  revalidatePath("/");
  revalidatePath("/analytics");
  revalidatePath("/addresses");
  revalidatePath("/companies");
  if (companyId) revalidatePath(`/companies/${companyId}`);
}

export async function createContact(formData: FormData) {
  const session = await requireEditor();
  const orgId = session.user.organizationId!;

  const parsed = contactSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email") || "",
    phone: formData.get("phone") || "",
    jobTitle: formData.get("jobTitle") || "",
    companyId: formData.get("companyId") || "",
    relationshipStatus: formData.get("relationshipStatus") || "Warm Lead",
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid contact details");
  }

  const { firstName, lastName } = splitDisplayName(parsed.data.displayName);
  const email = cleanEmail(parsed.data.email) ?? (parsed.data.email?.trim() || null);
  const companyId =
    parsed.data.companyId && isUuid(parsed.data.companyId)
      ? parsed.data.companyId
      : null;

  if (companyId) {
    const [owned] = await db
      .select({ id: companies.id })
      .from(companies)
      .where(
        and(
          eq(companies.id, companyId),
          eq(companies.organizationId, orgId),
          isNull(companies.archivedAt),
        ),
      )
      .limit(1);
    if (!owned) throw new Error("Invalid company");
  }

  const [created] = await db
    .insert(contacts)
    .values({
      organizationId: orgId,
      displayName: parsed.data.displayName.trim(),
      firstName,
      lastName,
      email,
      phone: parsed.data.phone?.trim() || null,
      jobTitle: parsed.data.jobTitle?.trim() || null,
      companyId,
      relationshipStatus: parsed.data.relationshipStatus,
      source: "manual",
      createdBy: session.user.id,
    })
    .returning();

  revalidateContact(created.id);
  redirect(`/contacts/${created.id}`);
}

export async function updateContact(contactId: string, formData: FormData) {
  assertContactId(contactId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;

  const parsed = contactSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email") || "",
    phone: formData.get("phone") || "",
    jobTitle: formData.get("jobTitle") || "",
    companyId: formData.get("companyId") || "",
    companyName: formData.get("companyName") || "",
    domain: formData.get("domain") || "",
    relationshipStatus: formData.get("relationshipStatus") || "Warm Lead",
    outreachDate: formData.get("outreachDate") || "",
    lastInteractionDate: formData.get("lastInteractionDate") || "",
    addressId: formData.get("addressId") || "",
    addressLine1: formData.get("addressLine1") || "",
    city: formData.get("city") || "",
    state: formData.get("state") || "",
    postcode: formData.get("postcode") || "",
    country: formData.get("country") || "",
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid contact details");
  }

  const { firstName, lastName } = splitDisplayName(parsed.data.displayName);
  // Allow saving incomplete emails as plain text; clean when valid
  const rawEmail = parsed.data.email?.trim() || "";
  const email = cleanEmail(rawEmail) ?? (rawEmail || null);
  const outreachDate = parseDateOnly(parsed.data.outreachDate);
  const lastInteractionAt = parseDateTimeFromDateInput(parsed.data.lastInteractionDate);

  let companyId =
    parsed.data.companyId && isUuid(parsed.data.companyId)
      ? parsed.data.companyId
      : null;
  const companyName = parsed.data.companyName?.trim() || "";
  const domain = cleanCompanyDomain(parsed.data.domain);

  if (companyId) {
    await db
      .update(companies)
      .set({
        ...(companyName ? { name: companyName } : {}),
        domain,
        website: domain ? `https://${domain}` : null,
        country: parsed.data.country?.trim() || null,
        updatedAt: new Date(),
      })
      .where(
        and(eq(companies.id, companyId), eq(companies.organizationId, orgId)),
      );
  } else if (companyName) {
    const [createdCompany] = await db
      .insert(companies)
      .values({
        organizationId: orgId,
        name: companyName,
        domain,
        website: domain ? `https://${domain}` : null,
        country: parsed.data.country?.trim() || null,
        createdBy: session.user.id,
      })
      .returning();
    companyId = createdCompany.id;
  }

  const [updated] = await db
    .update(contacts)
    .set({
      displayName: parsed.data.displayName.trim(),
      firstName,
      lastName,
      email,
      phone: parsed.data.phone?.trim() || null,
      jobTitle: parsed.data.jobTitle?.trim() || null,
      companyId,
      relationshipStatus: parsed.data.relationshipStatus,
      firstContactDate: outreachDate,
      lastInteractionAt,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(contacts.id, contactId),
        eq(contacts.organizationId, orgId),
        isNull(contacts.archivedAt),
      ),
    )
    .returning({ id: contacts.id });

  if (!updated) {
    throw new Error("Contact not found");
  }

  const city = parsed.data.city?.trim() || null;
  const state = parsed.data.state?.trim() || null;
  const country = parsed.data.country?.trim() || null;
  const addressLine1 = parsed.data.addressLine1?.trim() || null;
  const postcode = parsed.data.postcode?.trim() || null;
  const addressId =
    parsed.data.addressId && isUuid(parsed.data.addressId)
      ? parsed.data.addressId
      : "";
  const verificationStatus =
    city && state && country ? "partial" : city || state || country ? "unverified" : "missing";
  const rawAddress = [addressLine1, city, state, postcode, country]
    .filter(Boolean)
    .join(", ");

  if (addressId) {
    await db
      .update(addresses)
      .set({
        city,
        state,
        country,
        addressLine1,
        postcode,
        rawAddress: rawAddress || null,
        verificationStatus,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(addresses.id, addressId),
          eq(addresses.organizationId, orgId),
          eq(addresses.contactId, contactId),
        ),
      );
  } else {
    await db.insert(addresses).values({
      organizationId: orgId,
      contactId,
      city,
      state,
      country,
      addressLine1,
      postcode,
      rawAddress: rawAddress || null,
      verificationStatus,
      isPrimary: true,
      addressType: "Business",
    });
  }

  revalidateContact(contactId, companyId);

  const returnTo = safeReturnPath(String(formData.get("returnTo") ?? ""), "/contacts");
  redirect(returnTo);
}

export async function updateContactStatus(contactId: string, formData: FormData) {
  assertContactId(contactId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;
  const status = String(formData.get("relationshipStatus") ?? "");

  const allowed = new Set<string>([
    ...statusSelectOptions,
    ...relationshipStatuses,
  ]);
  if (!allowed.has(status)) {
    throw new Error("Invalid status");
  }

  await db
    .update(contacts)
    .set({
      relationshipStatus: status,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(contacts.id, contactId),
        eq(contacts.organizationId, orgId),
        isNull(contacts.archivedAt),
      ),
    );

  revalidateContact(contactId);
}

export async function deleteContact(contactId: string, formData: FormData) {
  assertContactId(contactId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;
  const confirmed = String(formData.get("confirmDelete") ?? "") === "yes";
  if (!confirmed) {
    throw new Error("Delete was not confirmed");
  }

  await db
    .update(contacts)
    .set({
      archivedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(contacts.id, contactId),
        eq(contacts.organizationId, orgId),
        isNull(contacts.archivedAt),
      ),
    );

  revalidateContact(contactId);
  const returnTo = safeReturnPath(String(formData.get("returnTo") ?? ""), "/contacts");
  redirect(returnTo);
}

/** Set / clear outreach (Contact Date) for any status including Fallow. */
export async function updateOutreachDate(contactId: string, formData: FormData) {
  assertContactId(contactId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;
  const outreachDate = parseDateOnly(String(formData.get("outreachDate") ?? ""));

  await db
    .update(contacts)
    .set({
      firstContactDate: outreachDate,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(contacts.id, contactId),
        eq(contacts.organizationId, orgId),
        isNull(contacts.archivedAt),
      ),
    );

  revalidateContact(contactId);
}

export async function updateContactAddress(contactId: string, formData: FormData) {
  assertContactId(contactId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;
  const addressIdRaw = String(formData.get("addressId") ?? "");
  const addressId = isUuid(addressIdRaw) ? addressIdRaw : "";
  const city = String(formData.get("city") ?? "").trim().slice(0, 100) || null;
  const state = String(formData.get("state") ?? "").trim().slice(0, 100) || null;
  const country = String(formData.get("country") ?? "").trim().slice(0, 100) || null;
  const addressLine1 =
    String(formData.get("addressLine1") ?? "").trim().slice(0, 200) || null;
  const postcode =
    String(formData.get("postcode") ?? "").trim().slice(0, 20) || null;

  const verificationStatus =
    city && state && country ? "partial" : city || state || country ? "unverified" : "missing";
  const rawAddress = [addressLine1, city, state, postcode, country]
    .filter(Boolean)
    .join(", ");

  if (addressId) {
    await db
      .update(addresses)
      .set({
        city,
        state,
        country,
        addressLine1,
        postcode,
        rawAddress: rawAddress || null,
        verificationStatus,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(addresses.id, addressId),
          eq(addresses.organizationId, orgId),
          eq(addresses.contactId, contactId),
        ),
      );
  } else {
    await db.insert(addresses).values({
      organizationId: orgId,
      contactId,
      city,
      state,
      country,
      addressLine1,
      postcode,
      rawAddress: rawAddress || null,
      verificationStatus,
      isPrimary: true,
      addressType: "Business",
    });
  }

  revalidateContact(contactId);
  revalidatePath("/addresses");
}

export async function addInteraction(contactId: string, formData: FormData) {
  assertContactId(contactId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;

  const allowedTypes = new Set([
    "Email",
    "Call",
    "Meeting",
    "Message",
    "Note",
    "Other",
  ]);
  const allowedDirections = new Set(["Outbound", "Inbound", "Internal"]);

  const interactionType = String(formData.get("interactionType") ?? "Email");
  const direction = String(formData.get("direction") ?? "Outbound");
  if (!allowedTypes.has(interactionType) || !allowedDirections.has(direction)) {
    throw new Error("Invalid interaction");
  }

  const subject = String(formData.get("subject") ?? "").trim().slice(0, 200);
  const description = String(formData.get("description") ?? "")
    .trim()
    .slice(0, 5000);
  const occurredAtRaw = String(formData.get("occurredAt") ?? "");
  const occurredAt = occurredAtRaw ? new Date(occurredAtRaw) : new Date();
  if (Number.isNaN(occurredAt.getTime())) {
    throw new Error("Invalid date");
  }

  const [owned] = await db
    .select({ id: contacts.id })
    .from(contacts)
    .where(
      and(
        eq(contacts.id, contactId),
        eq(contacts.organizationId, orgId),
        isNull(contacts.archivedAt),
      ),
    )
    .limit(1);

  if (!owned) throw new Error("Contact not found");

  await db.insert(interactions).values({
    organizationId: orgId,
    contactId,
    interactionType,
    direction,
    subject: subject || null,
    description: description || null,
    occurredAt,
    createdBy: session.user.id,
  });

  const [existing] = await db
    .select({ lastInteractionAt: contacts.lastInteractionAt })
    .from(contacts)
    .where(
      and(eq(contacts.id, contactId), eq(contacts.organizationId, orgId)),
    )
    .limit(1);

  const shouldUpdate =
    !existing?.lastInteractionAt ||
    occurredAt > new Date(existing.lastInteractionAt);

  if (shouldUpdate) {
    await db
      .update(contacts)
      .set({
        lastInteractionAt: occurredAt,
        updatedAt: new Date(),
      })
      .where(
        and(eq(contacts.id, contactId), eq(contacts.organizationId, orgId)),
      );
  }

  revalidateContact(contactId);
}

export async function addNote(contactId: string, formData: FormData) {
  assertContactId(contactId);
  const session = await requireEditor();
  const orgId = session.user.organizationId!;
  const content = String(formData.get("content") ?? "").trim().slice(0, 5000);
  if (!content) return;

  const [owned] = await db
    .select({ id: contacts.id })
    .from(contacts)
    .where(
      and(
        eq(contacts.id, contactId),
        eq(contacts.organizationId, orgId),
        isNull(contacts.archivedAt),
      ),
    )
    .limit(1);

  if (!owned) throw new Error("Contact not found");

  await db.insert(clientNotes).values({
    organizationId: orgId,
    contactId,
    content,
    createdBy: session.user.id,
  });

  revalidateContact(contactId);
}
