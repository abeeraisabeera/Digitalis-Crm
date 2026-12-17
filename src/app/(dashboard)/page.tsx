import Link from "next/link";
import {
  CircleDashed,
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
        title="Client Book overview"
        subtitle="Historical clients & prospects from the Outreach Schedule — separate from Cold Pipeline."
        userName={session.user.name}
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/contacts?status=Fallow&sort=outreach-oldest" className="block">
          <KpiCard
            label="Fallow · needs outreach"
            value={stats.totals.fallow}
            hint="Clients waiting to be contacted"
            icon={<CircleDashed className="h-4 w-4" />}
            tone="warn"
          />
        </Link>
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
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-2">
        <div className="panel overflow-hidden border-amber-200 bg-gradient-to-br from-amber-50/90 to-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-100 px-5 py-4">
            <div>
              <h2 className="font-display text-2xl text-ink">Fallow · outreach queue</h2>
              <p className="text-sm text-ink-soft">
                These clients need contact — oldest Contact Date first.
              </p>
            </div>
            <Link
              href="/contacts?status=Fallow&sort=outreach-oldest"
              className="btn btn-secondary"
            >
              View all fallow
            </Link>
          </div>
          {stats.fallowClients.length === 0 ? (
            <div className="px-5 py-8 text-sm text-ink-soft">
              No Fallow clients right now. Contacts marked{" "}
              <strong>Fallow</strong> will appear here for outreach.
            </div>
          ) : (
            <div className="divide-y divide-amber-100">
              {stats.fallowClients.map((contact) => (
                <Link
                  key={contact.id}
                  href={`/contacts/${contact.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-amber-50/80"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">
                      {contact.displayName}
                    </p>
                    <p className="truncate text-sm text-ink-soft">
                      {contact.companyName ?? "No company"} ·{" "}
                      {contact.email ?? "No email"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-sm text-ink-soft">
                    {contact.firstContactDate
                      ? format(new Date(contact.firstContactDate), "dd MMM yyyy")
                      : "No Contact Date"}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="panel overflow-hidden border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 px-5 py-4">
            <div>
              <h2 className="font-display text-2xl text-ink">Retainer clients</h2>
              <p className="text-sm text-ink-soft">
                Ongoing partnerships — edit status anytime from contacts.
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
                    <p className="truncate font-semibold text-ink">
                      {contact.displayName}
                    </p>
                    <p className="truncate text-sm text-ink-soft">
                      {contact.companyName ?? "No company"} ·{" "}
                      {contact.email ?? "No email"}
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
        </div>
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
