import Link from "next/link";
import {
  AlertTriangle,
  CircleDot,
  Sparkles,
  Users,
} from "lucide-react";
import { format } from "date-fns";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { StatusChart } from "@/components/dashboard/status-chart";
import { Topbar } from "@/components/layout/topbar";
import { StatusBadge } from "@/components/ui/status-badge";
import { getDashboardStats } from "@/db/queries/dashboard";
import { requireSession } from "@/lib/session";

export default async function DashboardPage() {
  const session = await requireSession();
  const stats = await getDashboardStats(session.user.organizationId!);

  return (
    <>
      <Topbar
        title="Outreach overview"
        subtitle="Retainer clients first — ongoing relationships get the spotlight."
        userName={session.user.name}
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Retainer clients"
          value={stats.totals.retainer}
          hint="Highest priority · ongoing work"
          icon={<Sparkles className="h-4 w-4" />}
          tone="success"
        />
        <KpiCard
          label="Active clients"
          value={stats.totals.active}
          hint="Current non-retainer clients"
          icon={<CircleDot className="h-4 w-4" />}
          tone="brand"
        />
        <KpiCard
          label="Contacts"
          value={stats.totals.contacts}
          hint={`${stats.totals.companies} companies`}
          icon={<Users className="h-4 w-4" />}
        />
        <KpiCard
          label="Needs cleanup"
          value={
            stats.totals.messyNames +
            stats.totals.missingEmail +
            stats.totals.addressGaps
          }
          hint="Messy names, missing email, address gaps"
          icon={<AlertTriangle className="h-4 w-4" />}
          tone="warn"
        />
      </section>

      <section className="panel mt-5 overflow-hidden border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 px-5 py-4">
          <div>
            <h2 className="font-display text-2xl text-ink">Retainer clients</h2>
            <p className="text-sm text-ink-soft">
              Ongoing partnerships — edit status anytime from the contacts list or profile.
            </p>
          </div>
          <Link href="/contacts?status=Retainer" className="btn btn-primary">
            View all retainers
          </Link>
        </div>
        {stats.retainerClients.length === 0 ? (
          <div className="px-5 py-8 text-sm text-ink-soft">
            No retainer clients yet. Change a contact&apos;s status to{" "}
            <strong>Retainer</strong> to pin them here.
          </div>
        ) : (
          <div className="divide-y divide-emerald-100">
            {stats.retainerClients.map((contact) => (
              <Link
                key={contact.id}
                href={`/contacts/${contact.id}`}
                className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-emerald-50/80"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{contact.displayName}</p>
                  <p className="truncate text-sm text-ink-soft">
                    {contact.companyName ?? "No company"} · {contact.email ?? "No email"}
                  </p>
                </div>
                <div className="text-right text-sm text-ink-soft">
                  {contact.lastInteractionAt
                    ? format(new Date(contact.lastInteractionAt), "dd MMM yyyy")
                    : "No date"}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="panel p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl text-ink">Relationship mix</h2>
              <p className="text-sm text-ink-soft">
                Status distribution across your outreach book
              </p>
            </div>
            <Link href="/analytics" className="btn btn-secondary">
              Open analytics
            </Link>
          </div>
          <StatusChart data={stats.statusBreakdown} />
        </div>

        <div className="panel p-5">
          <h2 className="font-display text-2xl text-ink">Data quality</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Owner can edit any field — clean these up over time
          </p>
          <ul className="mt-5 space-y-3">
            <li className="flex items-center justify-between rounded-2xl bg-surface-muted px-4 py-3">
              <span className="text-sm text-ink-soft">Messy / placeholder names</span>
              <strong>{stats.totals.messyNames}</strong>
            </li>
            <li className="flex items-center justify-between rounded-2xl bg-surface-muted px-4 py-3">
              <span className="text-sm text-ink-soft">Missing company link</span>
              <strong>{stats.totals.missingCompany}</strong>
            </li>
            <li className="flex items-center justify-between rounded-2xl bg-surface-muted px-4 py-3">
              <span className="text-sm text-ink-soft">Address gaps</span>
              <strong>{stats.totals.addressGaps}</strong>
            </li>
            <li className="flex items-center justify-between rounded-2xl bg-surface-muted px-4 py-3">
              <span className="text-sm text-ink-soft">Ghosted contacts</span>
              <strong>{stats.totals.ghosted}</strong>
            </li>
          </ul>
        </div>
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-2">
        <div className="panel overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-display text-2xl text-ink">Recently updated</h2>
          </div>
          <div className="divide-y divide-line">
            {stats.recentContacts.map((contact) => (
              <Link
                key={contact.id}
                href={`/contacts/${contact.id}`}
                className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-surface-muted"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{contact.displayName}</p>
                  <p className="truncate text-sm text-ink-soft">
                    {contact.companyName ?? "No company"} · {contact.email ?? "No email"}
                  </p>
                </div>
                <StatusBadge status={contact.relationshipStatus} />
              </Link>
            ))}
          </div>
        </div>

        <div className="panel overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-display text-2xl text-ink">Interaction timeline</h2>
          </div>
          {stats.recentInteractions.length === 0 ? (
            <div className="px-5 py-8 text-sm text-ink-soft">
              No manual interactions yet. Imported last-interaction dates are
              historical snapshots — record new calls, emails, and meetings from
              a contact profile.
            </div>
          ) : (
            <div className="divide-y divide-line">
              {stats.recentInteractions.map((item) => (
                <div key={item.id} className="px-5 py-3.5">
                  <p className="font-medium text-ink">
                    {item.contactName ?? "Unknown contact"}
                  </p>
                  <p className="text-sm text-ink-soft">
                    {item.interactionType}
                    {item.subject ? ` · ${item.subject}` : ""} ·{" "}
                    {format(new Date(item.occurredAt), "dd MMM yyyy")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
