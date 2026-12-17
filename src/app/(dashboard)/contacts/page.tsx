import Link from "next/link";
import { format } from "date-fns";
import { ArrowDownWideNarrow, Pencil, Plus } from "lucide-react";
import {
  deleteContact,
  updateContactStatus,
  updateOutreachDate,
} from "@/actions/contacts";
import { DeleteContactButton } from "@/components/contacts/delete-contact-button";
import { Topbar } from "@/components/layout/topbar";
import { IconSelect } from "@/components/ui/icon-select";
import { InlineOutreachDate } from "@/components/ui/inline-outreach-date";
import { StatusSelect } from "@/components/ui/status-select";
import { listContacts, type ContactSort } from "@/db/queries/contacts";
import { canEdit } from "@/lib/permissions";
import { requireSession } from "@/lib/session";
import { statusSelectOptions } from "@/lib/status-options";
import { cn } from "@/lib/utils";

const SORT_OPTIONS: { value: ContactSort; label: string }[] = [
  { value: "priority", label: "Priority" },
  { value: "recent", label: "Interaction · newest" },
  { value: "oldest", label: "Interaction · oldest" },
  { value: "outreach-recent", label: "Contact Date · newest" },
  { value: "outreach-oldest", label: "Contact Date · oldest" },
  { value: "name", label: "Name A–Z" },
];

function isContactSort(value: string | undefined): value is ContactSort {
  return (
    value === "priority" ||
    value === "recent" ||
    value === "oldest" ||
    value === "outreach-recent" ||
    value === "outreach-oldest" ||
    value === "name"
  );
}

function contactsHref(parts: {
  q?: string;
  status?: string;
  sort?: string;
  page?: number;
}) {
  const params = new URLSearchParams();
  if (parts.q) params.set("q", parts.q);
  if (parts.status && parts.status !== "all") params.set("status", parts.status);
  if (parts.sort && parts.sort !== "priority") params.set("sort", parts.sort);
  if (parts.page && parts.page > 1) params.set("page", String(parts.page));
  const query = params.toString();
  return query ? `/contacts?${query}` : "/contacts";
}

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string; sort?: string }>;
}) {
  const session = await requireSession();
  const editable = canEdit(session.user.role);
  const params = await searchParams;
  const page = Number(params.page ?? "1") || 1;
  const status = params.status ?? "all";
  const q = params.q ?? "";
  const sort: ContactSort = isContactSort(params.sort) ? params.sort : "priority";

  const data = await listContacts({
    organizationId: session.user.organizationId!,
    q,
    status,
    sort,
    page,
    pageSize: 30,
  });

  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const listPath = contactsHref({ q, status, sort, page });
  const editHref = (contactId: string) =>
    `/contacts/${contactId}?returnTo=${encodeURIComponent(listPath)}`;

  return (
    <>
      <Topbar
        title="Client Book contacts"
        subtitle="Outreach Schedule clients & prospects — not Cold Pipeline."
        userName={session.user.name}
      />

      <form className="filter-bar mb-4">
        <div className="flex flex-wrap items-center gap-1">
          <Link
            href={contactsHref({ q, status: "all", sort })}
            className={cn("filter-chip", status === "all" && "is-active")}
          >
            All
          </Link>
          <Link
            href={contactsHref({ q, status: "Retainer", sort })}
            className={cn("filter-chip", status === "Retainer" && "is-active")}
          >
            Retainer
          </Link>
          <Link
            href={contactsHref({ q, status: "Active Client", sort })}
            className={cn("filter-chip", status === "Active Client" && "is-active")}
          >
            Active
          </Link>
          <Link
            href={contactsHref({ q, status: "Fallow", sort: "outreach-oldest" })}
            className={cn("filter-chip", status === "Fallow" && "is-active")}
          >
            Fallow
          </Link>
        </div>

        <span className="filter-divider hidden sm:block" />

        <div className="flex flex-wrap items-center gap-1">
          <Link
            href={contactsHref({ q, status, sort: "recent" })}
            className={cn("filter-chip", sort === "recent" && "is-active")}
          >
            Newest
          </Link>
          <Link
            href={contactsHref({ q, status, sort: "oldest" })}
            className={cn("filter-chip", sort === "oldest" && "is-active")}
          >
            Oldest
          </Link>
        </div>

        <span className="filter-divider hidden md:block" />

        <input
          name="q"
          defaultValue={q}
          placeholder="Search…"
          className="filter-input min-w-[10rem] flex-1 basis-[12rem]"
        />
        <IconSelect
          name="status"
          defaultValue={status}
          compact
          className="w-[10.5rem] shrink-0"
          icon="CircleDot"
          iconMap="clientStatus"
          aria-label="Status"
        >
          <option value="all">All statuses</option>
          {statusSelectOptions.map((item) => (
            <option key={item} value={item}>
              {item === "Retainer" ? "Retainer ★" : item}
            </option>
          ))}
        </IconSelect>
        <IconSelect
          name="sort"
          defaultValue={sort}
          compact
          className="w-[12rem] shrink-0"
          icon="ArrowDownWideNarrow"
          aria-label="Sort"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </IconSelect>
        <button type="submit" className="filter-chip is-active">
          Apply
        </button>
        {editable ? (
          <Link
            href="/contacts/new"
            className="filter-icon-btn ml-auto"
            aria-label="New contact"
            title="New contact"
          >
            <Plus className="h-4 w-4" />
          </Link>
        ) : null}
      </form>

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface-muted text-ink-soft">
              <tr>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">
                  <Link
                    href={contactsHref({
                      q,
                      status,
                      sort:
                        sort === "outreach-recent"
                          ? "outreach-oldest"
                          : "outreach-recent",
                    })}
                    className="inline-flex items-center gap-1.5 hover:text-brand"
                    title="Toggle sort by outreach / contact date"
                  >
                    Contact Date
                    <ArrowDownWideNarrow className="h-3.5 w-3.5" />
                  </Link>
                </th>
                <th className="px-4 py-3 font-medium">
                  <Link
                    href={contactsHref({
                      q,
                      status,
                      sort: sort === "recent" ? "oldest" : "recent",
                    })}
                    className="inline-flex items-center gap-1.5 hover:text-brand"
                    title="Toggle sort by last interaction"
                  >
                    Last interaction
                    <ArrowDownWideNarrow className="h-3.5 w-3.5" />
                  </Link>
                </th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.rows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    "hover:bg-surface-muted/70",
                    row.relationshipStatus === "Retainer" && "bg-emerald-50/50",
                    row.relationshipStatus === "Fallow" && "bg-stone-50/70",
                  )}
                >
                  <td className="px-4 py-3">
                    <Link
                      href={editHref(row.id)}
                      className="font-medium text-ink hover:text-brand"
                    >
                      {row.displayName}
                    </Link>
                    <p className="text-ink-soft">{row.email ?? "No email"}</p>
                  </td>
                  <td className="px-4 py-3">
                    {row.companyId ? (
                      <Link
                        href={`/companies/${row.companyId}`}
                        className="hover:text-brand"
                      >
                        {row.companyName}
                      </Link>
                    ) : (
                      <span className="text-ink-soft">—</span>
                    )}
                    <p className="text-ink-soft">{row.companyDomain ?? ""}</p>
                  </td>
                  <td className="px-4 py-3">
                    {editable ? (
                      <StatusSelect
                        contactId={row.id}
                        value={row.relationshipStatus}
                        action={updateContactStatus}
                        compact
                      />
                    ) : (
                      <span>{row.relationshipStatus}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {editable ? (
                      <InlineOutreachDate
                        contactId={row.id}
                        value={row.firstContactDate}
                        action={updateOutreachDate}
                      />
                    ) : row.firstContactDate ? (
                      format(new Date(row.firstContactDate), "dd MMM yyyy")
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    {row.lastInteractionAt
                      ? format(new Date(row.lastInteractionAt), "dd MMM yyyy")
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    {[row.city, row.state].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={editHref(row.id)}
                        aria-label={`Edit ${row.displayName}`}
                        title="Edit"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white transition hover:bg-brand-strong"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      {editable ? (
                        <DeleteContactButton
                          contactId={row.id}
                          contactName={row.displayName}
                          returnTo={listPath}
                          action={deleteContact}
                          compact
                        />
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-ink-soft">
          <p>
            Showing {data.rows.length} of {data.total} contacts
          </p>
          <div className="flex gap-2">
            <Link
              href={contactsHref({ q, status, sort, page: Math.max(1, page - 1) })}
              className={cn("btn btn-secondary", page <= 1 && "pointer-events-none opacity-40")}
            >
              Previous
            </Link>
            <span className="px-2 py-2">
              Page {page} / {totalPages}
            </span>
            <Link
              href={contactsHref({
                q,
                status,
                sort,
                page: Math.min(totalPages, page + 1),
              })}
              className={cn(
                "btn btn-secondary",
                page >= totalPages && "pointer-events-none opacity-40",
              )}
            >
              Next
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
