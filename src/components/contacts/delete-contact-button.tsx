"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function DeleteContactButton({
  contactId,
  contactName,
  returnTo = "/contacts",
  action,
  compact = false,
}: {
  contactId: string;
  contactName: string;
  returnTo?: string;
  action: (contactId: string, formData: FormData) => Promise<void>;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Delete ${contactName}`}
        title="Delete"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full border border-rose-200 bg-danger-soft text-danger transition hover:bg-rose-100",
          compact ? "h-9 w-9" : "h-10 gap-2 px-4",
        )}
      >
        <Trash2 className="h-4 w-4" />
        {!compact ? <span className="text-sm font-semibold">Delete</span> : null}
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[rgba(28,43,51,0.35)] p-4"
          role="presentation"
          onClick={() => !pending && setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-contact-title"
            className="panel w-full max-w-md p-5 shadow-[0_20px_50px_rgba(28,43,51,0.2)]"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="delete-contact-title" className="font-display text-2xl text-ink">
              Delete contact?
            </h2>
            <p className="mt-2 text-sm text-ink-soft">
              This will remove <strong className="text-ink">{contactName}</strong> from
              your contacts list. This cannot be undone from the list view.
            </p>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={pending}
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
              <form
                action={(formData) => {
                  startTransition(async () => {
                    await action(contactId, formData);
                  });
                }}
              >
                <input type="hidden" name="confirmDelete" value="yes" />
                <input type="hidden" name="returnTo" value={returnTo} />
                <button
                  type="submit"
                  className="btn border border-rose-300 bg-danger text-white hover:bg-rose-700"
                  disabled={pending}
                >
                  {pending ? "Deleting…" : "Yes, delete"}
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
