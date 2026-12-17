"use client";

import { useId, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HoldToConfirm } from "@/components/animations";
import { scalePop, springs } from "@/components/animations/animation-variants";
import { useReducedMotionPreference } from "@/components/animations/use-reduced-motion";

export function ColdArchiveDialog({
  open,
  onClose,
  title,
  description,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  onConfirm: () => void | Promise<void>;
}) {
  const reduced = useReducedMotionPreference();
  const [pending, startTransition] = useTransition();
  const titleId = useId();

  function confirm() {
    startTransition(async () => {
      await onConfirm();
      onClose();
    });
  }

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[rgba(28,43,51,0.35)] p-4"
          role="presentation"
          onClick={() => !pending && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={reduced ? false : scalePop.initial}
            animate={scalePop.animate}
            exit={scalePop.exit}
            transition={reduced ? { duration: 0 } : springs.snappy}
            className="panel w-full max-w-md p-5"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id={titleId} className="font-display text-2xl">
              {title}
            </h2>
            <p className="mt-2 text-sm text-ink-soft">{description}</p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={pending}
                onClick={onClose}
              >
                Cancel
              </button>
              {!reduced ? (
                <HoldToConfirm
                  label="Hold to archive"
                  disabled={pending}
                  onConfirm={confirm}
                />
              ) : null}
              <button
                type="button"
                className="btn border border-rose-300 bg-danger text-white hover:bg-rose-700"
                disabled={pending}
                onClick={confirm}
              >
                {pending ? "Archiving…" : "Confirm archive"}
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
