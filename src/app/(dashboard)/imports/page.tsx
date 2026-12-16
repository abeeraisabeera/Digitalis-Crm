import { desc, eq } from "drizzle-orm";
import { format } from "date-fns";
import { Topbar } from "@/components/layout/topbar";
import { db } from "@/db";
import { importBatches } from "@/db/schema";
import { requireSession } from "@/lib/session";

export default async function ImportsPage() {
  const session = await requireSession();
  const batches = await db
    .select()
    .from(importBatches)
    .where(eq(importBatches.organizationId, session.user.organizationId!))
    .orderBy(desc(importBatches.createdAt))
    .limit(20);

  return (
    <>
      <Topbar
        title="Imports"
        subtitle="Fortnightly spreadsheet ingestion history. Upload + preview commit comes next."
        userName={session.user.name}
      />

      <div className="panel mb-4 p-5">
        <p className="text-sm text-ink-soft">
          Initial outreach seed is already loaded. A guided CSV/XLSX upload with
          conflict preview is the next phase of the import engine.
        </p>
      </div>

      <div className="panel overflow-hidden">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-surface-muted text-ink-soft">
            <tr>
              <th className="px-4 py-3 font-medium">File</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Inserted</th>
              <th className="px-4 py-3 font-medium">Errors</th>
              <th className="px-4 py-3 font-medium">When</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {batches.map((batch) => (
              <tr key={batch.id}>
                <td className="px-4 py-3 font-medium">{batch.filename}</td>
                <td className="px-4 py-3">{batch.status}</td>
                <td className="px-4 py-3">{batch.insertedRows ?? 0}</td>
                <td className="px-4 py-3">{batch.errorRows ?? 0}</td>
                <td className="px-4 py-3 text-ink-soft">
                  {format(new Date(batch.createdAt), "dd MMM yyyy HH:mm")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
