import { createContact } from "@/actions/contacts";
import { Topbar } from "@/components/layout/topbar";
import { IconSelect } from "@/components/ui/icon-select";
import { db } from "@/db";
import { companies } from "@/db/schema";
import { requireEditor } from "@/lib/permissions";
import { statusSelectOptions } from "@/lib/status-options";
import { and, asc, eq, isNull } from "drizzle-orm";

export default async function NewContactPage() {
  const session = await requireEditor();
  const orgId = session.user.organizationId!;

  const companyOptions = await db
    .select({ id: companies.id, name: companies.name })
    .from(companies)
    .where(and(eq(companies.organizationId, orgId), isNull(companies.archivedAt)))
    .orderBy(asc(companies.name));

  return (
    <>
      <Topbar
        title="New contact"
        subtitle="Create an individual person record, optionally linked to a company."
        userName={session.user.name}
      />

      <form action={createContact} className="panel mx-auto max-w-2xl space-y-4 p-6">
        <label className="block text-sm font-medium">
          Display name
          <input name="displayName" required className="input-field mt-1.5" />
        </label>
        <label className="block text-sm font-medium">
          Email
          <input name="email" type="email" className="input-field mt-1.5" />
        </label>
        <label className="block text-sm font-medium">
          Phone
          <input name="phone" className="input-field mt-1.5" />
        </label>
        <label className="block text-sm font-medium">
          Job title
          <input name="jobTitle" className="input-field mt-1.5" />
        </label>
        <label className="block text-sm font-medium">
          Company
          <IconSelect
            name="companyId"
            defaultValue=""
            className="mt-1.5"
            icon="Building2"
            aria-label="Company"
          >
            <option value="">No company</option>
            {companyOptions.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </IconSelect>
        </label>
        <label className="block text-sm font-medium">
          Relationship status
          <IconSelect
            name="relationshipStatus"
            defaultValue="Warm Lead"
            className="mt-1.5"
            icon="CircleDot"
            iconMap="clientStatus"
            aria-label="Relationship status"
          >
            {statusSelectOptions.map((status) => (
              <option key={status} value={status}>
                {status === "Retainer" ? "Retainer ★" : status}
              </option>
            ))}
          </IconSelect>
        </label>
        <button type="submit" className="btn btn-primary">
          Create contact
        </button>
      </form>
    </>
  );
}
