import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import {
  addColdProspectNote,
  convertColdProspect,
  updateColdProspect,
  updateColdProspectStatus,
} from "@/actions/cold-pipeline";
import { MagneticButton } from "@/components/animations";
import { ColdDetailActions } from "@/components/cold/cold-detail-actions";
import { ColdProspectFields } from "@/components/cold/cold-prospect-fields";
import { ColdStatusBadge } from "@/components/cold/cold-status-badge";
import { ColdStatusSelect } from "@/components/cold/cold-status-select";
import { Topbar } from "@/components/layout/topbar";
import { getColdProspectById } from "@/db/queries/cold-pipeline";
import { canEdit } from "@/lib/permissions";
import { isUuid } from "@/lib/security";
import { requireSession } from "@/lib/session";
import { safeReturnPath } from "@/lib/utils";

export default async function ColdProspectDetailPage({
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
  const returnTo = safeReturnPath(query.returnTo, "/cold-pipeline");
  const prospect = await getColdProspectById(session.user.organizationId!, id);
  if (!prospect) notFound();

  const saveProspect = updateColdProspect.bind(null, prospect.id);
  const addNote = addColdProspectNote.bind(null, prospect.id);
  const alreadyConverted = Boolean(prospect.convertedAt);
  const archived = Boolean(prospect.archivedAt);

  return (
    <>
      <Topbar
        title={prospect.businessName}
        subtitle="Cold Pipeline prospect — separate from Client Book until converted."
        userName={session.user.name}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href={returnTo} className="btn btn-secondary">
          Back
        </Link>
        {alreadyConverted && prospect.convertedContactId ? (
          <Link
            href={`/contacts/${prospect.convertedContactId}`}
            className="btn btn-primary"
          >
            Open Client Book contact
          </Link>
        ) : null}
        {editable && !alreadyConverted && !archived ? (
          <form action={convertColdProspect.bind(null, prospect.id)}>
            <MagneticButton type="submit" className="btn btn-primary">
              Convert to Client Book
            </MagneticButton>
          </form>
        ) : null}
        {editable ? (
          <ColdDetailActions
            prospectId={prospect.id}
            businessName={prospect.businessName}
            isFavorite={Boolean(prospect.isFavorite)}
            archived={archived}
            returnTo={returnTo}
          />
        ) : null}
      </div>

      {alreadyConverted ? (
        <div className="mb-4 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
          Converted to Client Book on{" "}
          {prospect.convertedAt
            ? format(new Date(prospect.convertedAt), "dd MMM yyyy")
            : "—"}
          . Cold record kept for traceability.
        </div>
      ) : null}

      {archived ? (
        <div className="mb-4 rounded-2xl border border-amber-200 bg-warn-soft px-4 py-3 text-sm text-warn">
          This prospect is archived and hidden from the default Cold Pipeline list.
        </div>
      ) : null}

      <section className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="panel space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl">Prospect details</h2>
            {editable && !alreadyConverted && !archived ? (
              <ColdStatusSelect
                prospectId={prospect.id}
                value={prospect.outreachStatus}
                action={updateColdProspectStatus}
              />
            ) : (
              <ColdStatusBadge status={prospect.outreachStatus} />
            )}
          </div>

          {editable && !archived ? (
            <form action={saveProspect} className="space-y-4">
              <input
                type="hidden"
                name="returnTo"
                value={`/cold-pipeline/${prospect.id}`}
              />
              <ColdProspectFields values={prospect} />
              <MagneticButton type="submit" className="btn btn-primary w-full sm:w-auto">
                Save changes
              </MagneticButton>
            </form>
          ) : (
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-ink-soft">Contact</dt>
                <dd className="font-medium">{prospect.contactName ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Email</dt>
                <dd className="font-medium">{prospect.email ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Phone</dt>
                <dd className="font-medium">{prospect.phone ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Domain</dt>
                <dd className="font-medium">{prospect.domain ?? "—"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-ink-soft">Details</dt>
                <dd className="font-medium whitespace-pre-wrap">
                  {prospect.businessDetails ?? "—"}
                </dd>
              </div>
            </dl>
          )}
        </div>

        <div className="panel space-y-4 p-4 sm:p-5">
          <h2 className="font-display text-2xl">Notes / history</h2>
          {editable && !archived ? (
            <form action={addNote} className="space-y-2">
              <textarea
                name="content"
                rows={3}
                placeholder="Add a note or interaction…"
                className="input-field"
              />
              <button type="submit" className="btn btn-secondary w-full sm:w-auto">
                Add note
              </button>
            </form>
          ) : null}
          <div className="divide-y divide-line">
            {prospect.notes.length === 0 ? (
              <p className="py-4 text-sm text-ink-soft">No notes yet.</p>
            ) : (
              prospect.notes.map((note) => (
                <div key={note.id} className="py-3">
                  <p className="whitespace-pre-wrap text-sm text-ink">{note.content}</p>
                  <p className="mt-1 text-xs text-ink-soft">
                    {format(new Date(note.createdAt), "dd MMM yyyy HH:mm")}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </>
  );
}
