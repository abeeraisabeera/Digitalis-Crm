import { and, asc, eq, ne } from "drizzle-orm";
import { Topbar } from "@/components/layout/topbar";
import { db } from "@/db";
import { addresses, contacts } from "@/db/schema";
import { requireSession } from "@/lib/session";
import Link from "next/link";

export default async function AddressesPage() {
  const session = await requireSession();
  const orgId = session.user.organizationId!;

  const gaps = await db
    .select({
      id: addresses.id,
      verificationStatus: addresses.verificationStatus,
      city: addresses.city,
      state: addresses.state,
      country: addresses.country,
      contactId: addresses.contactId,
      contactName: contacts.displayName,
    })
    .from(addresses)
    .leftJoin(contacts, eq(addresses.contactId, contacts.id))
    .where(
      and(
        eq(addresses.organizationId, orgId),
        ne(addresses.verificationStatus, "verified"),
      ),
    )
    .orderBy(asc(addresses.verificationStatus))
    .limit(100);

  return (
    <>
      <Topbar
        title="Address audit"
        subtitle="Find incomplete or unverified addresses and repair them gradually."
        userName={session.user.name}
      />

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface-muted text-ink-soft">
              <tr>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {gaps.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3">
                    {row.contactId ? (
                      <Link
                        href={`/contacts/${row.contactId}`}
                        className="font-medium hover:text-brand"
                      >
                        {row.contactName ?? "Contact"}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    {[row.city, row.state, row.country].filter(Boolean).join(", ") ||
                      "Missing"}
                  </td>
                  <td className="px-4 py-3">{row.verificationStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
