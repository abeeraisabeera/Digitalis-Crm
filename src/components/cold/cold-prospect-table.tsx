"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  archiveColdProspect,
  bulkArchiveColdProspects,
  bulkUpdateColdStatus,
  restoreColdProspect,
  toggleColdProspectFavorite,
} from "@/actions/cold-pipeline";
import {
  AnimatedMenu,
  ExpandableSearch,
  LiquidFavorite,
} from "@/components/animations";
import { ColdArchiveDialog } from "@/components/cold/cold-archive-dialog";
import { ColdEditModal } from "@/components/cold/cold-edit-modal";
import { ColdStatusBadge } from "@/components/cold/cold-status-badge";
import { ColdStatusSelect } from "@/components/cold/cold-status-select";
import { IconSelect } from "@/components/ui/icon-select";
import { updateColdProspectStatus } from "@/actions/cold-pipeline";
import { coldStatusSelectOptions } from "@/lib/cold-status";
import { cn } from "@/lib/utils";

const DEFAULT_VISIBLE = 5;

type Row = {
  id: string;
  businessName: string;
  contactName: string | null;
  email: string | null;
  phone?: string | null;
  domain: string | null;
  website?: string | null;
  linkedinUrl?: string | null;
  industry: string | null;
  businessDetails?: string | null;
  city: string | null;
  state: string | null;
  country?: string | null;
  rawAddress?: string | null;
  outreachStatus: string;
  lastContactedAt: Date | string | null;
  source?: string | null;
  isFavorite?: boolean;
  archivedAt?: Date | string | null;
  convertedAt: Date | string | null;
  convertedContactId?: string | null;
};

export function ColdProspectTable({
  rows,
  editable,
  returnTo,
  showArchived = false,
}: {
  rows: Row[];
  editable: boolean;
  returnTo: string;
  showArchived?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [archiveId, setArchiveId] = useState<string | null>(null);
  const [bulkArchiveOpen, setBulkArchiveOpen] = useState(false);
  const [, startTransition] = useTransition();

  const canToggle = rows.length > DEFAULT_VISIBLE;
  const visibleRows =
    expanded || !canToggle ? rows : rows.slice(0, DEFAULT_VISIBLE);
  const hiddenCount = rows.length - DEFAULT_VISIBLE;
  const editRow = rows.find((row) => row.id === editId) ?? null;
  const allVisibleSelected =
    visibleRows.length > 0 &&
    visibleRows.every((row) => selected.includes(row.id));

  const selectedSet = useMemo(() => new Set(selected), [selected]);

  function toggleSelect(id: string) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function toggleAllVisible() {
    if (allVisibleSelected) {
      setSelected((current) =>
        current.filter((id) => !visibleRows.some((row) => row.id === id)),
      );
      return;
    }
    setSelected((current) => [
      ...new Set([...current, ...visibleRows.map((row) => row.id)]),
    ]);
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-ink-soft">
        No cold prospects match these filters.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {editable && selected.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface-muted px-3 py-2">
          <p className="text-sm text-ink-soft">{selected.length} selected</p>
          <form
            className="flex flex-wrap items-center gap-2"
            action={(formData) => {
              formData.set("ids", selected.join(","));
              startTransition(async () => {
                await bulkUpdateColdStatus(formData);
                setSelected([]);
              });
            }}
          >
            <IconSelect
              name="outreachStatus"
              defaultValue="Invite Sent"
              compact
              className="w-[11rem]"
              icon="Mail"
              iconMap="coldStatus"
              aria-label="Bulk outreach status"
            >
              {coldStatusSelectOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </IconSelect>
            <button type="submit" className="btn btn-secondary">
              Update status
            </button>
          </form>
          <button
            type="button"
            className="btn border border-rose-300 bg-danger-soft text-danger"
            onClick={() => setBulkArchiveOpen(true)}
          >
            Archive selected
          </button>
        </div>
      ) : null}

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {visibleRows.map((row) => (
          <article key={row.id} className="panel space-y-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  href={`/cold-pipeline/${row.id}?returnTo=${encodeURIComponent(returnTo)}`}
                  className="font-semibold hover:text-brand"
                >
                  {row.businessName}
                </Link>
                <p className="text-sm text-ink-soft">{row.contactName ?? "—"}</p>
              </div>
              <div className="flex items-center gap-1">
                {editable ? (
                  <LiquidFavorite
                    active={Boolean(row.isFavorite)}
                    onToggle={() => toggleColdProspectFavorite(row.id)}
                  />
                ) : null}
                <RowMenu
                  row={row}
                  editable={editable}
                  showArchived={showArchived}
                  returnTo={returnTo}
                  onEdit={() => setEditId(row.id)}
                  onArchive={() => setArchiveId(row.id)}
                />
              </div>
            </div>
            <ColdStatusBadge status={row.outreachStatus} />
            <p className="text-xs text-ink-soft">
              {row.industry ?? "No industry"} ·{" "}
              {row.lastContactedAt
                ? format(new Date(row.lastContactedAt), "dd MMM yyyy")
                : "No contact date"}
            </p>
          </article>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden rounded-2xl border border-line md:block">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b border-line bg-surface-muted px-4 py-3">
          <p className="text-sm font-medium text-ink">
            {rows.length} prospect{rows.length === 1 ? "" : "s"}
            {canToggle && !expanded ? (
              <span className="ml-2 font-normal text-ink-soft">
                (showing {DEFAULT_VISIBLE})
              </span>
            ) : null}
          </p>
          <p className="text-xs text-ink-soft">Cold Pipeline only — not Client Book</p>
        </div>
        <div className="overflow-x-auto rounded-b-2xl">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface text-ink-soft">
              <tr>
                {editable ? (
                  <th className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      aria-label="Select all visible"
                      checked={allVisibleSelected}
                      onChange={toggleAllVisible}
                    />
                  </th>
                ) : null}
                <th className="px-4 py-2.5 font-medium">Business</th>
                <th className="px-4 py-2.5 font-medium">Contact</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="hidden px-4 py-2.5 font-medium lg:table-cell">Industry</th>
                <th className="hidden px-4 py-2.5 font-medium xl:table-cell">
                  Last contacted
                </th>
                <th className="px-4 py-2.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visibleRows.map((row) => (
                <tr key={row.id} className="hover:bg-surface-muted/70">
                  {editable ? (
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        aria-label={`Select ${row.businessName}`}
                        checked={selectedSet.has(row.id)}
                        onChange={() => toggleSelect(row.id)}
                      />
                    </td>
                  ) : null}
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/cold-pipeline/${row.id}?returnTo=${encodeURIComponent(returnTo)}`}
                      className="font-medium hover:text-brand"
                    >
                      {row.businessName}
                    </Link>
                    <p className="text-xs text-ink-soft">{row.domain ?? "—"}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-ink">{row.contactName ?? "—"}</p>
                    <p className="text-xs text-ink-soft">{row.email ?? "No email"}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    {editable && !row.convertedAt && !row.archivedAt ? (
                      <ColdStatusSelect
                        prospectId={row.id}
                        value={row.outreachStatus}
                        action={updateColdProspectStatus}
                        compact
                      />
                    ) : (
                      <ColdStatusBadge status={row.outreachStatus} />
                    )}
                  </td>
                  <td className="hidden px-4 py-2.5 text-ink-soft lg:table-cell">
                    {row.industry ?? "—"}
                  </td>
                  <td className="hidden px-4 py-2.5 text-ink-soft xl:table-cell">
                    {row.lastContactedAt
                      ? format(new Date(row.lastContactedAt), "dd MMM yyyy")
                      : "—"}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-1">
                      {editable ? (
                        <LiquidFavorite
                          active={Boolean(row.isFavorite)}
                          onToggle={() => toggleColdProspectFavorite(row.id)}
                        />
                      ) : null}
                      <RowMenu
                        row={row}
                        editable={editable}
                        showArchived={showArchived}
                        returnTo={returnTo}
                        onEdit={() => setEditId(row.id)}
                        onArchive={() => setArchiveId(row.id)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {canToggle ? (
          <div className="border-t border-line bg-surface-muted/60 px-4 py-3">
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand transition hover:text-brand-strong"
            >
              {expanded ? (
                <>
                  <ChevronUp className="h-4 w-4" aria-hidden />
                  Show less
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4" aria-hidden />
                  Show {hiddenCount} more
                </>
              )}
            </button>
          </div>
        ) : null}
      </div>

      {editRow ? (
        <ColdEditModal
          open={Boolean(editId)}
          onClose={() => setEditId(null)}
          prospectId={editRow.id}
          values={editRow}
        />
      ) : null}

      <ColdArchiveDialog
        open={Boolean(archiveId)}
        onClose={() => setArchiveId(null)}
        title="Archive cold prospect?"
        description="The prospect will leave the default Cold Pipeline view. Notes and history stay intact and can be restored from Archived."
        onConfirm={async () => {
          if (!archiveId) return;
          const formData = new FormData();
          formData.set("confirmDelete", "yes");
          formData.set("returnTo", returnTo);
          await archiveColdProspect(archiveId, formData);
        }}
      />

      <ColdArchiveDialog
        open={bulkArchiveOpen}
        onClose={() => setBulkArchiveOpen(false)}
        title="Archive selected prospects?"
        description={`${selected.length} prospect(s) will be archived from the Cold Pipeline.`}
        onConfirm={async () => {
          const formData = new FormData();
          formData.set("confirmDelete", "yes");
          formData.set("ids", selected.join(","));
          await bulkArchiveColdProspects(formData);
          setSelected([]);
        }}
      />
    </div>
  );
}

function RowMenu({
  row,
  editable,
  showArchived,
  returnTo,
  onEdit,
  onArchive,
}: {
  row: Row;
  editable: boolean;
  showArchived: boolean;
  returnTo: string;
  onEdit: () => void;
  onArchive: () => void;
}) {
  return (
    <AnimatedMenu
      label={`Actions for ${row.businessName}`}
      items={[
        {
          id: "view",
          label: "View",
          href: `/cold-pipeline/${row.id}?returnTo=${encodeURIComponent(returnTo)}`,
        },
        ...(editable && !showArchived
          ? [
              { id: "edit", label: "Edit", onSelect: onEdit },
              {
                id: "favourite",
                label: row.isFavorite ? "Unfavourite" : "Favourite",
                onSelect: () => {
                  void toggleColdProspectFavorite(row.id);
                },
              },
              {
                id: "archive",
                label: "Archive",
                destructive: true,
                onSelect: onArchive,
              },
            ]
          : []),
        ...(editable && showArchived
          ? [
              {
                id: "restore",
                label: "Restore",
                onSelect: () => {
                  void restoreColdProspect(row.id);
                },
              },
            ]
          : []),
      ]}
    />
  );
}

export function ColdPipelineSearch({ defaultValue }: { defaultValue?: string }) {
  return (
    <ExpandableSearch
      name="q"
      defaultValue={defaultValue}
      placeholder="Search business, contact, email…"
      className={cn("w-full sm:w-auto")}
    />
  );
}
