import Link from "next/link";
import { Topbar } from "@/components/layout/topbar";
import { listCompanies } from "@/db/queries/companies";
import { requireSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const q = params.q ?? "";
  const page = Number(params.page ?? "1") || 1;

  const data = await listCompanies(session.user.organizationId!, q, page, 30);
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  return (
    <>
      <Topbar
        title="Companies"
        subtitle="Investigate businesses and the people linked to them."
        userName={session.user.name}
      />

      <div className="panel mb-4 p-4">
        <form className="flex flex-col gap-3 sm:flex-row">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search company or domain…"
            className="input-field"
          />
          <button type="submit" className="btn btn-primary">
            Search
          </button>
        </form>
      </div>

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface-muted text-ink-soft">
              <tr>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Domain</th>
                <th className="px-4 py-3 font-medium">Country</th>
                <th className="px-4 py-3 font-medium">Contacts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.rows.map((row) => (
                <tr key={row.id} className="hover:bg-surface-muted/70">
                  <td className="px-4 py-3">
                    <Link
                      href={`/companies/${row.id}`}
                      className="font-medium hover:text-brand"
                    >
                      {row.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{row.domain ?? "—"}</td>
                  <td className="px-4 py-3 text-ink-soft">{row.country ?? "—"}</td>
                  <td className="px-4 py-3">{row.contactCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-ink-soft">
          <p>
            Showing {data.rows.length} of {data.total} companies
          </p>
          <div className="flex gap-2">
            <Link
              href={`/companies?q=${encodeURIComponent(q)}&page=${Math.max(1, page - 1)}`}
              className={cn("btn btn-secondary", page <= 1 && "pointer-events-none opacity-40")}
            >
              Previous
            </Link>
            <span className="px-2 py-2">
              Page {page} / {totalPages}
            </span>
            <Link
              href={`/companies?q=${encodeURIComponent(q)}&page=${Math.min(totalPages, page + 1)}`}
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
