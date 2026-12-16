import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { updateCompany } from "@/actions/companies";
import { updateContactStatus } from "@/actions/contacts";
import { Topbar } from "@/components/layout/topbar";
import { StatusSelect } from "@/components/ui/status-select";
import { getCompanyById } from "@/db/queries/companies";
import { canEdit } from "@/lib/permissions";
import { isUuid } from "@/lib/security";
import { requireSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const editable = canEdit(session.user.role);
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const company = await getCompanyById(session.user.organizationId!, id);
  if (!company) notFound();

  const saveCompany = updateCompany.bind(null, company.id);

  return (
    <>
      <Topbar
        title={company.name}
        subtitle={
          editable
            ? "Edit company details and linked people. Retainer contacts stay highlighted."
            : "View company details and linked people. Retainer contacts stay highlighted."
        }
        userName={session.user.name}
      />

      <div className="mb-4">
        <Link href="/companies" className="btn btn-secondary">
          Back to companies
        </Link>
      </div>

      <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <div className="panel p-5">
          <h2 className="font-display text-2xl">Edit company</h2>
          {editable ? (
            <form action={saveCompany} className="mt-4 space-y-3">
              <label className="block text-sm font-medium">
                Name
                <input
                  name="name"
                  required
                  defaultValue={company.name}
                  className="input-field mt-1.5"
                />
              </label>
              <label className="block text-sm font-medium">
                Domain
                <input
                  name="domain"
                  defaultValue={company.domain ?? ""}
                  className="input-field mt-1.5"
                  placeholder="example.com.au"
                />
              </label>
              <label className="block text-sm font-medium">
                Website
                <input
                  name="website"
                  defaultValue={company.website ?? ""}
                  className="input-field mt-1.5"
                />
              </label>
              <label className="block text-sm font-medium">
                Country
                <input
                  name="country"
                  defaultValue={company.country ?? ""}
                  className="input-field mt-1.5"
                />
              </label>
              <label className="block text-sm font-medium">
                Company notes
                <textarea
                  name="companyNotes"
                  rows={3}
                  defaultValue={company.companyNotes ?? ""}
                  className="input-field mt-1.5"
                />
              </label>
              <button type="submit" className="btn btn-primary">
                Save company
              </button>
            </form>
          ) : (
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-ink-soft">Domain</dt>
                <dd className="font-medium">{company.domain ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-soft">Country</dt>
                <dd className="font-medium">{company.country ?? "—"}</dd>
              </div>
            </dl>
          )}
        </div>

        <div className="panel p-5">
          <h2 className="font-display text-2xl">Addresses</h2>
          <div className="mt-4 space-y-3">
            {company.addresses.length === 0 ? (
              <p className="text-sm text-ink-soft">No company addresses stored.</p>
            ) : (
              company.addresses.map((address) => (
                <div key={address.id} className="rounded-2xl border border-line px-4 py-3">
                  <p className="font-medium">
                    {[address.city, address.state, address.country]
                      .filter(Boolean)
                      .join(", ") || "Incomplete"}
                  </p>
                  <p className="text-sm text-ink-soft">{address.verificationStatus}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="panel mt-5 overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-display text-2xl">People at this company</h2>
        </div>
        <div className="divide-y divide-line">
          {company.contacts.map((contact) => (
            <div
              key={contact.id}
              className={cn(
                "flex flex-wrap items-center justify-between gap-3 px-5 py-3.5",
                contact.relationshipStatus === "Retainer" && "bg-emerald-50/60",
              )}
            >
              <Link href={`/contacts/${contact.id}`} className="min-w-0 hover:text-brand">
                <p className="font-medium">{contact.displayName}</p>
                <p className="text-sm text-ink-soft">
                  {contact.email ?? "No email"}
                  {contact.lastInteractionAt
                    ? ` · Last ${format(new Date(contact.lastInteractionAt), "dd MMM yyyy")}`
                    : ""}
                </p>
              </Link>
              {editable ? (
                <StatusSelect
                  contactId={contact.id}
                  value={contact.relationshipStatus}
                  action={updateContactStatus}
                  compact
                />
              ) : null}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
