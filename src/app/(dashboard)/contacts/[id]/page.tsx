import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { and, asc, eq, isNull } from "drizzle-orm";
import {
  addInteraction,
  addNote,
  deleteContact,
  updateContact,
  updateContactStatus,
} from "@/actions/contacts";
import { DeleteContactButton } from "@/components/contacts/delete-contact-button";
import { Topbar } from "@/components/layout/topbar";
import { DateField, toDateInputValue } from "@/components/ui/date-field";
import { IconSelect } from "@/components/ui/icon-select";
import { StatusSelect } from "@/components/ui/status-select";
import { db } from "@/db";
import { getContactById } from "@/db/queries/contacts";
import { companies } from "@/db/schema";
import { canEdit } from "@/lib/permissions";
import { isUuid } from "@/lib/security";
import { requireSession } from "@/lib/session";
import { statusSelectOptions } from "@/lib/status-options";
import { safeReturnPath } from "@/lib/utils";

export default async function ContactDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const session = await requireSession();
  const editable = canEdit(session.user.role);
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const query = await searchParams;
  const returnTo = safeReturnPath(query.returnTo, "/contacts");
  const contact = await getContactById(session.user.organizationId!, id);
  if (!contact) notFound();

  const companyOptions = await db
    .select({ id: companies.id, name: companies.name })
    .from(companies)
    .where(
      and(
        eq(companies.organizationId, session.user.organizationId!),
        isNull(companies.archivedAt),
      ),
    )
    .orderBy(asc(companies.name));

  const saveContact = updateContact.bind(null, contact.id);
  const createInteraction = addInteraction.bind(null, contact.id);
  const createNote = addNote.bind(null, contact.id);
  const primaryAddress = contact.addresses[0];

  return (
    <>
      <Topbar
        title={`Edit: ${contact.displayName}`}
        subtitle="Change any field below, pick dates from the calendar, then press Save details."
        userName={session.user.name}
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        {editable ? (
          <div className="min-w-[220px]">
            <StatusSelect
              contactId={contact.id}
              value={contact.relationshipStatus}
              action={updateContactStatus}
            />
          </div>
        ) : null}
        {contact.companyId ? (
          <Link href={`/companies/${contact.companyId}`} className="btn btn-secondary">
            View company
          </Link>
        ) : null}
        <Link href={returnTo} className="btn btn-secondary">
          Back to list
        </Link>
        {editable ? (
          <DeleteContactButton
            contactId={contact.id}
            contactName={contact.displayName}
            returnTo={returnTo}
            action={deleteContact}
          />
        ) : null}
      </div>

      <section className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-5">
          <div className="panel p-5">
            <h2 className="font-display text-2xl">Edit name, email, domain &amp; more</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Type into the boxes → choose dates with the calendar → click{" "}
              <strong>Save details</strong> (you’ll return to your previous list view).
            </p>

            {editable ? (
              <form action={saveContact} className="mt-5 grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="addressId" value={primaryAddress?.id ?? ""} />
                <input type="hidden" name="returnTo" value={returnTo} />

                <label className="block text-sm font-medium sm:col-span-2">
                  Name
                  <input
                    name="displayName"
                    required
                    defaultValue={contact.displayName}
                    className="input-field mt-1.5"
                    placeholder="Full name"
                  />
                </label>

                <label className="block text-sm font-medium">
                  Email
                  <input
                    name="email"
                    type="text"
                    inputMode="email"
                    defaultValue={contact.email ?? ""}
                    className="input-field mt-1.5"
                    placeholder="name@company.com"
                  />
                </label>

                <label className="block text-sm font-medium">
                  Phone
                  <input
                    name="phone"
                    defaultValue={contact.phone ?? ""}
                    className="input-field mt-1.5"
                  />
                </label>

                <label className="block text-sm font-medium">
                  Company name
                  <input
                    name="companyName"
                    defaultValue={contact.companyName ?? ""}
                    className="input-field mt-1.5"
                    placeholder="Business name"
                  />
                </label>

                <label className="block text-sm font-medium">
                  Domain
                  <input
                    name="domain"
                    defaultValue={contact.companyDomain ?? ""}
                    className="input-field mt-1.5"
                    placeholder="example.com.au"
                  />
                </label>

                <label className="block text-sm font-medium sm:col-span-2">
                  Link existing company (optional)
                  <IconSelect
                    name="companyId"
                    defaultValue={contact.companyId ?? ""}
                    className="mt-1.5"
                    icon="Building2"
                    aria-label="Link existing company"
                  >
                    <option value="">None / create from company name above</option>
                    {companyOptions.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </IconSelect>
                </label>

                <label className="block text-sm font-medium">
                  Job title
                  <input
                    name="jobTitle"
                    defaultValue={contact.jobTitle ?? ""}
                    className="input-field mt-1.5"
                  />
                </label>

                <label className="block text-sm font-medium">
                  Status
                  <IconSelect
                    name="relationshipStatus"
                    defaultValue={
                      contact.relationshipStatus === "Follow"
                        ? "Fallow"
                        : contact.relationshipStatus
                    }
                    className="mt-1.5"
                    icon="CircleDot"
                    iconMap="clientStatus"
                    aria-label="Relationship status"
                  >
                    {statusSelectOptions.map((status) => (
                      <option key={status} value={status}>
                        {status === "Retainer" ? "Retainer ★ (priority / ongoing)" : status}
                      </option>
                    ))}
                  </IconSelect>
                </label>

                <div className="sm:col-span-2 mt-2 rounded-2xl border border-brand/20 bg-brand-soft/40 p-4">
                  <p className="mb-1 text-sm font-semibold text-ink">
                    Schedule dates
                  </p>
                  <p className="mb-3 text-xs text-ink-soft">
                    Contact Date from <strong>📅 Outreach Schedule</strong> (not Cold
                    Outreach). Use for Fallow and any status when you reach out.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <DateField
                      name="outreachDate"
                      label="Contact Date"
                      hint="When you contacted them on the Outreach Schedule"
                      defaultValue={toDateInputValue(contact.firstContactDate)}
                    />
                    <DateField
                      name="lastInteractionDate"
                      label="Last interaction"
                      hint="Most recent touchpoint snapshot"
                      defaultValue={toDateInputValue(contact.lastInteractionAt)}
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 mt-2 border-t border-line pt-4">
                  <p className="mb-3 text-sm font-semibold text-ink">Location</p>
                </div>

                <label className="block text-sm font-medium sm:col-span-2">
                  Street
                  <input
                    name="addressLine1"
                    defaultValue={primaryAddress?.addressLine1 ?? ""}
                    className="input-field mt-1.5"
                  />
                </label>
                <label className="block text-sm font-medium">
                  City / suburb
                  <input
                    name="city"
                    defaultValue={primaryAddress?.city ?? ""}
                    className="input-field mt-1.5"
                  />
                </label>
                <label className="block text-sm font-medium">
                  State
                  <input
                    name="state"
                    defaultValue={primaryAddress?.state ?? ""}
                    className="input-field mt-1.5"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Postcode
                  <input
                    name="postcode"
                    defaultValue={primaryAddress?.postcode ?? ""}
                    className="input-field mt-1.5"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Country
                  <input
                    name="country"
                    defaultValue={primaryAddress?.country ?? ""}
                    className="input-field mt-1.5"
                  />
                </label>

                <div className="sm:col-span-2 pt-2">
                  <button type="submit" className="btn btn-primary">
                    Save details
                  </button>
                </div>
              </form>
            ) : (
              <p className="mt-3 text-sm text-ink-soft">View-only access.</p>
            )}

          </div>

          <div className="panel p-5">
            <h2 className="font-display text-2xl">Notes</h2>
            {editable ? (
              <form action={createNote} className="mt-4 space-y-3">
                <textarea
                  name="content"
                  rows={3}
                  placeholder="Add an internal observation…"
                  className="input-field"
                  required
                />
                <button type="submit" className="btn btn-secondary">
                  Save note
                </button>
              </form>
            ) : null}
            <div className="mt-4 space-y-3">
              {contact.notes.map((note) => (
                <div key={note.id} className="rounded-2xl border border-line px-4 py-3">
                  <p className="whitespace-pre-wrap text-sm">{note.content}</p>
                  <p className="mt-2 text-xs text-ink-soft">
                    {format(new Date(note.createdAt), "dd MMM yyyy HH:mm")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="panel p-5">
            <h2 className="font-display text-2xl">Log interaction</h2>
            {editable ? (
              <form action={createInteraction} className="mt-4 space-y-3">
                <IconSelect
                  name="interactionType"
                  defaultValue="Email"
                  icon="MessageSquare"
                  aria-label="Interaction type"
                >
                  {["Email", "Call", "Meeting", "WhatsApp", "LinkedIn", "Proposal", "Other"].map(
                    (type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ),
                  )}
                </IconSelect>
                <IconSelect
                  name="direction"
                  defaultValue="Outbound"
                  icon="ArrowLeftRight"
                  aria-label="Direction"
                >
                  <option value="Outbound">Outbound</option>
                  <option value="Inbound">Inbound</option>
                </IconSelect>
                <input
                  type="datetime-local"
                  name="occurredAt"
                  className="input-field"
                  defaultValue={new Date().toISOString().slice(0, 16)}
                />
                <input name="subject" placeholder="Subject" className="input-field" />
                <textarea
                  name="description"
                  rows={4}
                  placeholder="What happened?"
                  className="input-field"
                />
                <button type="submit" className="btn btn-primary w-full">
                  Record interaction
                </button>
              </form>
            ) : (
              <p className="mt-3 text-sm text-ink-soft">View-only access.</p>
            )}
          </div>

          <div className="panel p-5">
            <h2 className="font-display text-2xl">Timeline</h2>
            <div className="mt-4 space-y-3">
              {contact.interactions.length === 0 ? (
                <p className="text-sm text-ink-soft">
                  No manual interactions yet.
                </p>
              ) : (
                contact.interactions.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-line px-4 py-3">
                    <p className="font-medium">
                      {item.interactionType}
                      {item.direction ? ` · ${item.direction}` : ""}
                    </p>
                    {item.subject ? <p className="text-sm">{item.subject}</p> : null}
                    {item.description ? (
                      <p className="mt-1 text-sm text-ink-soft">{item.description}</p>
                    ) : null}
                    <p className="mt-2 text-xs text-ink-soft">
                      {format(new Date(item.occurredAt), "dd MMM yyyy HH:mm")}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
