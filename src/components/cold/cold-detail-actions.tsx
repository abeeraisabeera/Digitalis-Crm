"use client";

import { useState, useTransition } from "react";
import {
  archiveColdProspect,
  restoreColdProspect,
  toggleColdProspectFavorite,
} from "@/actions/cold-pipeline";
import { LiquidFavorite } from "@/components/animations";
import { ColdArchiveDialog } from "@/components/cold/cold-archive-dialog";

export function ColdDetailActions({
  prospectId,
  businessName,
  isFavorite,
  archived,
  returnTo,
}: {
  prospectId: string;
  businessName: string;
  isFavorite: boolean;
  archived: boolean;
  returnTo: string;
}) {
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <LiquidFavorite
        active={isFavorite}
        onToggle={() => toggleColdProspectFavorite(prospectId)}
      />
      {archived ? (
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            startTransition(async () => {
              await restoreColdProspect(prospectId);
            });
          }}
        >
          Restore
        </button>
      ) : (
        <button
          type="button"
          className="btn border border-rose-300 bg-danger-soft text-danger"
          onClick={() => setOpen(true)}
        >
          Archive
        </button>
      )}
      <ColdArchiveDialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Archive ${businessName}?`}
        description="Removes this prospect from the default Cold Pipeline view. History is preserved and restore is available under Archived."
        onConfirm={async () => {
          const formData = new FormData();
          formData.set("confirmDelete", "yes");
          formData.set("returnTo", returnTo);
          await archiveColdProspect(prospectId, formData);
        }}
      />
    </div>
  );
}
