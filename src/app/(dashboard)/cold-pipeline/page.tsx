import Link from "next/link";
import { Plus, Snowflake } from "lucide-react";
import { MagneticButton, VelocityCard } from "@/components/animations";
import {
  ColdPipelineSearch,
  ColdProspectTable,
} from "@/components/cold/cold-prospect-table";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { Topbar } from "@/components/layout/topbar";
import {
  getColdPipelineStats,
  listColdProspects,
} from "@/db/queries/cold-pipeline";
import { coldStatusSelectOptions } from "@/lib/cold-status";
import { canEdit } from "@/lib/permissions";
import { requireSession } from "@/lib/session";
import { cn } from "@/lib/utils";

function coldHref(parts: {
  q?: string;
  status?: string;
  page?: number;
  favorites?: boolean;
  archived?: boolean;
}) {
  const params = new URLSearchParams();
  if (parts.q) params.set("q", parts.q);
  if (parts.status && parts.status !== "all") params.set("status", parts.status);
  if (parts.favorites) params.set("favorites", "1");
  if (parts.archived) params.set("archived", "1");
  if (parts.page && parts.page > 1) params.set("page", String(parts.page));
  const query = params.toString();
  return query ? `/cold-pipeline?${query}` : "/cold-pipeline";
}

export default async function ColdPipelinePage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    page?: string;
    favorites?: string;
    archived?: string;
  }>;
}) {
  const session = await requireSession();
  const editable = canEdit(session.user.role);
  const orgId = session.user.organizationId!;
  const params = await searchParams;
  const page = Number(params.page ?? "1") || 1;
  const status = params.status ?? "all";
  const q = params.q ?? "";
  const favoritesOnly = params.favorites === "1";
  const showArchived = params.archived === "1";

  const [stats, data] = await Promise.all([
    getColdPipelineStats(orgId),
    listColdProspects({
      organizationId: orgId,
      q,
      status,
      favoritesOnly,
      showArchived,
      page,
      pageSize: 50,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const listPath = coldHref({
    q,
    status,
    page,
    favorites: favoritesOnly,
    archived: showArchived,
  });

  return (
    <>
      <Topbar
        title="Cold Pipeline"
        subtitle="Net-new businesses discovered independently — kept separate from the Client Book."
        userName={session.user.name}
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <VelocityCard>
          <KpiCard
            label="Cold prospects"
            value={stats.total}
            hint="Cold Pipeline only"
            icon={<Snowflake className="h-4 w-4" />}
            tone="brand"
          />
        </VelocityCard>
        <VelocityCard>
          <KpiCard
            label="Invite Sent"
            value={stats.byStatus["Invite Sent"] ?? 0}
            hint="Awaiting response"
          />
        </VelocityCard>
        <VelocityCard>
          <KpiCard
            label="Connected"
            value={stats.byStatus.Connected ?? 0}
            hint="Engaged cold leads"
            tone="success"
          />
        </VelocityCard>
        <VelocityCard>
          <KpiCard
            label="Converted to Client Book"
            value={stats.converted}
            hint="Promoted with trace kept"
            tone="success"
          />
        </VelocityCard>
      </section>

      <section className="panel mt-5 p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl">Prospects</h2>
            <p className="text-sm text-ink-soft">
              Search, edit, favourite, and archive cold outreach without touching Client Book analytics.
            </p>
          </div>
          {editable ? (
            <MagneticButton href="/cold-pipeline/new" className="btn btn-primary">
              <Plus className="h-4 w-4" />
              Add prospect
            </MagneticButton>
          ) : null}
        </div>

        <form className="filter-bar mb-4">
          <div className="flex w-full flex-wrap items-center gap-1">
            <Link
              href={coldHref({ q, status: "all", favorites: favoritesOnly, archived: showArchived })}
              className={cn("filter-chip", status === "all" && "is-active")}
            >
              All
            </Link>
            {coldStatusSelectOptions.map((item) => (
              <Link
                key={item}
                href={coldHref({
                  q,
                  status: item,
                  favorites: favoritesOnly,
                  archived: showArchived,
                })}
                className={cn("filter-chip", status === item && "is-active")}
              >
                {item}
                <span className="ml-1 text-[0.7rem] opacity-70">
                  {stats.byStatus[item] ?? 0}
                </span>
              </Link>
            ))}
            <Link
              href={coldHref({
                q,
                status,
                favorites: !favoritesOnly,
                archived: showArchived,
              })}
              className={cn("filter-chip", favoritesOnly && "is-active")}
            >
              Favourites
            </Link>
            <Link
              href={coldHref({
                q,
                status,
                favorites: favoritesOnly,
                archived: !showArchived,
              })}
              className={cn("filter-chip", showArchived && "is-active")}
            >
              Archived
            </Link>
          </div>
          <ColdPipelineSearch defaultValue={q} />
          {status !== "all" ? (
            <input type="hidden" name="status" value={status} />
          ) : null}
          {favoritesOnly ? <input type="hidden" name="favorites" value="1" /> : null}
          {showArchived ? <input type="hidden" name="archived" value="1" /> : null}
          <button type="submit" className="filter-chip is-active">
            Search
          </button>
        </form>

        <ColdProspectTable
          rows={data.rows}
          editable={editable}
          returnTo={listPath}
          showArchived={showArchived}
        />

        {totalPages > 1 ? (
          <div className="mt-4 flex items-center justify-between text-sm">
            <p className="text-ink-soft">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              {page > 1 ? (
                <Link
                  href={coldHref({
                    q,
                    status,
                    page: page - 1,
                    favorites: favoritesOnly,
                    archived: showArchived,
                  })}
                  className="btn btn-secondary"
                >
                  Previous
                </Link>
              ) : null}
              {page < totalPages ? (
                <Link
                  href={coldHref({
                    q,
                    status,
                    page: page + 1,
                    favorites: favoritesOnly,
                    archived: showArchived,
                  })}
                  className="btn btn-secondary"
                >
                  Next
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </>
  );
}
