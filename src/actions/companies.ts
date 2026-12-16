"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { companies } from "@/db/schema";
import { cleanCompanyDomain } from "@/lib/clean";
import { requireEditor } from "@/lib/permissions";
import { isUuid } from "@/lib/security";

export async function updateCompany(companyId: string, formData: FormData) {
  if (!isUuid(companyId)) {
    throw new Error("Invalid company id");
  }

  const session = await requireEditor();
  const orgId = session.user.organizationId!;

  const name = String(formData.get("name") ?? "").trim().slice(0, 200);
  const domain = cleanCompanyDomain(
    String(formData.get("domain") ?? "").slice(0, 253),
  );
  const website =
    String(formData.get("website") ?? "").trim().slice(0, 500) || null;
  const country =
    String(formData.get("country") ?? "").trim().slice(0, 100) || null;
  const companyNotes =
    String(formData.get("companyNotes") ?? "").trim().slice(0, 5000) || null;

  if (!name) throw new Error("Company name is required");

  await db
    .update(companies)
    .set({
      name,
      domain,
      website: website ?? (domain ? `https://${domain}` : null),
      country,
      companyNotes,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(companies.id, companyId),
        eq(companies.organizationId, orgId),
        isNull(companies.archivedAt),
      ),
    );

  revalidatePath(`/companies/${companyId}`);
  revalidatePath("/companies");
  revalidatePath("/contacts");
}
