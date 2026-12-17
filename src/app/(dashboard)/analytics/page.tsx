import { Topbar } from "@/components/layout/topbar";
import { KpiCard } from "@/components/dashboard/kpi-card";
import {
  OutreachOutcomeChart,
  OutreachStatusStackChart,
  OutreachVolumeChart,
} from "@/components/dashboard/outreach-charts";
import {
  PeriodClientTable,
  PeriodExplorerControls,
} from "@/components/dashboard/period-explorer";
import { StatusChart } from "@/components/dashboard/status-chart";
import {
  getAvailablePeriodYears,
  getContactsForPeriod,
  getOutreachAnalytics,
  type PeriodBasis,
} from "@/db/queries/analytics";
import { getDashboardStats } from "@/db/queries/dashboard";
import { requireSession } from "@/lib/session";
import { CalendarRange, Users } from "lucide-react";

function parseBasis(value?: string): PeriodBasis {
  return value === "interaction" ? "interaction" : "contact";
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string; basis?: string }>;
}) {
  const session = await requireSession();
  const orgId = session.user.organizationId!;
  const params = await searchParams;

  const [stats, outreach, years] = await Promise.all([
    getDashboardStats(orgId),
    getOutreachAnalytics(orgId),
    getAvailablePeriodYears(orgId),
  ]);

  const basis = parseBasis(params.basis);
  const fallbackYear =
    years[0] ??
    (outreach.monthlyVolume.at(-1)
      ? Number(outreach.monthlyVolume.at(-1)!.month.slice(0, 4))
      : new Date().getFullYear());
  const year = Number(params.year) || fallbackYear;
  const monthRaw = params.month ? Number(params.month) : null;
  const month =
    monthRaw && monthRaw >= 1 && monthRaw <= 12 ? monthRaw : null;

  const period = await getContactsForPeriod(orgId, { year, month, basis });

  const monthOptions = outreach.monthlyVolume
    .filter((row) => row.month.startsWith(`${year}-`))
    .map((row) => ({
      month: row.month,
      label: row.label.replace(` ${year}`, ""),
      value: row.value,
    }));

  const returnTo = `/analytics?basis=${basis}&year=${year}${
    month ? `&month=${month}` : ""
  }`;

  return (
    <>
      <Topbar
        title="Client Book analytics"
        subtitle="Outreach Schedule only — Cold Pipeline prospects are excluded from these charts and bid calculations."
        userName={session.user.name}
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          label="With Contact Date"
          value={outreach.totals.withOutreach}
          hint="Outreach Schedule Contact Date set"
          icon={<CalendarRange className="h-4 w-4" />}
          tone="brand"
        />
        <KpiCard
          label="No Contact Date yet"
          value={outreach.totals.withoutOutreach}
          hint="On the schedule, date still empty"
          icon={<Users className="h-4 w-4" />}
          tone="warn"
        />
        <KpiCard
          label="Schedule contacts"
          value={outreach.totals.totalContacts}
          hint="Imported from Outreach Schedule"
          icon={<Users className="h-4 w-4" />}
        />
      </section>

      <section className="panel mt-5 p-5">
        <h2 className="font-display text-2xl">Clients by month &amp; year</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Pick a year and month to list every client from that period. Use Contact
          Date for “who we outreached in Nov 2024,” or Last interaction for activity.
        </p>
        <div className="mt-4">
          <PeriodExplorerControls
            years={years.length > 0 ? years : [fallbackYear]}
            year={year}
            month={month}
            basis={basis}
            monthOptions={monthOptions}
          />
        </div>
        <div className="mt-4">
          <PeriodClientTable
            rows={period.rows}
            label={period.label}
            basis={period.basis}
            returnTo={returnTo}
          />
        </div>
        {period.statusBreakdown.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {period.isCompletedPeriod && period.historicalBidSent > 0 ? (
              <span className="rounded-full border border-brand/30 bg-brand-soft px-3 py-1 text-xs text-brand">
                Historical Bid Sent:{" "}
                <strong className="text-ink">{period.historicalBidSent}</strong>
                <span className="ml-1 opacity-80">
                  (Lost + Ghosted + On-Hold + One-Off + Retainer + Warm Lead)
                </span>
              </span>
            ) : null}
            {!period.isCompletedPeriod && period.pendingBids > 0 ? (
              <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs text-blue-800">
                Pending Bid: <strong>{period.pendingBids}</strong>
              </span>
            ) : null}
            {period.statusBreakdown.map((item) => (
              <span
                key={item.status}
                className="rounded-full border border-line bg-surface-muted px-3 py-1 text-xs text-ink-soft"
              >
                {item.status}: <strong className="text-ink">{item.value}</strong>
              </span>
            ))}
          </div>
        ) : null}
      </section>

      <section className="panel mt-5 p-5">
        <h2 className="font-display text-2xl">Contact dates over time</h2>
        <p className="mt-1 text-sm text-ink-soft">
          How many Outreach Schedule clients got a Contact Date each month. Use the
          period explorer above to open any month’s client list.
        </p>
        <div className="mt-4">
          <OutreachVolumeChart data={outreach.monthlyVolume} />
        </div>
      </section>

      <section className="panel mt-5 p-5">
        <h2 className="font-display text-2xl">
          Contacted Clients (Bid Outcomes)
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          Outreach volume that received bids, broken down by how relationships
          eventually ended. For completed months, Historical Bid Sent = Lost +
          Ghosted + On-Hold + One-Off + Retainer + Warm Lead. Current-month{" "}
          <strong>Pending Bid</strong> stays separate until prospects engage or
          are reclassified — never counted as Ghosted early.
        </p>
        <div className="mt-4">
          <OutreachStatusStackChart
            data={outreach.stackedByMonth}
            statuses={outreach.statuses}
          />
        </div>
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-2">
        <div className="panel p-5">
          <h2 className="font-display text-2xl">Status of contacts with a Contact Date</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Current relationship mix among Outreach Schedule clients who have a
            Contact Date.
          </p>
          <div className="mt-4">
            <OutreachOutcomeChart data={outreach.outcomeByStatus} />
          </div>
        </div>

        <div className="panel p-5">
          <h2 className="font-display text-2xl">All contacts by status</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Full book distribution (including those without a Contact Date).
          </p>
          <div className="mt-4">
            <StatusChart data={stats.statusBreakdown} />
          </div>
        </div>
      </section>
    </>
  );
}
