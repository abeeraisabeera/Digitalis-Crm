"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { updateColdProspectInline } from "@/actions/cold-pipeline";
import {
  ColdProspectFields,
  type ColdProspectFormValues,
} from "@/components/cold/cold-prospect-fields";
import { ProgressButton, type ProgressState } from "@/components/animations";
import { scalePop, springs } from "@/components/animations/animation-variants";
import { useReducedMotionPreference } from "@/components/animations/use-reduced-motion";

export function ColdEditModal({
  open,
  onClose,
  prospectId,
  values,
}: {
  open: boolean;
  onClose: () => void;
  prospectId: string;
  values: ColdProspectFormValues;
}) {
  const reduced = useReducedMotionPreference();
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<ProgressState>("idle");
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    dialogRef.current?.querySelector<HTMLElement>("input,button,select,textarea")?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center bg-[rgba(28,43,51,0.4)] p-0 sm:items-center sm:p-4"
          role="presentation"
          onClick={() => !pending && onClose()}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={reduced ? false : scalePop.initial}
            animate={scalePop.animate}
            exit={scalePop.exit}
            transition={reduced ? { duration: 0 } : springs.snappy}
            className="panel max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl p-5 sm:rounded-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id={titleId} className="font-display text-2xl">
              Edit cold prospect
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Changes save to Neon and refresh the Cold Pipeline list.
            </p>

            <form
              className="mt-4 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                const formData = new FormData(event.currentTarget);
                setError(null);
                setState("loading");
                startTransition(async () => {
                  const result = await updateColdProspectInline(prospectId, formData);
                  if (!result.ok) {
                    setState("error");
                    setError(result.error);
                    return;
                  }
                  setState("success");
                  window.setTimeout(() => onClose(), 700);
                });
              }}
            >
              <ColdProspectFields values={values} idPrefix={`edit-${prospectId}-`} />
              {error ? (
                <p className="rounded-xl border border-rose-200 bg-danger-soft px-3 py-2 text-sm text-danger">
                  {error}
                </p>
              ) : null}
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={pending}
                  onClick={onClose}
                >
                  Cancel
                </button>
                <ProgressButton
                  type="submit"
                  className="btn-primary"
                  state={state}
                  idleLabel="Save changes"
                  disabled={pending}
                />
              </div>
            </form>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
