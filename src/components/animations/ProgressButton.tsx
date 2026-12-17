"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, LoaderCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { springs } from "./animation-variants";
import { useReducedMotionPreference } from "./use-reduced-motion";

export type ProgressState = "idle" | "loading" | "success" | "error";

export function ProgressButton({
  children,
  state = "idle",
  idleLabel,
  loadingLabel = "Saving…",
  successLabel = "Saved",
  errorLabel = "Failed",
  className,
  disabled,
  type = "button",
  onClick,
  formAction,
}: {
  children?: React.ReactNode;
  state?: ProgressState;
  idleLabel?: string;
  loadingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  formAction?: React.ButtonHTMLAttributes<HTMLButtonElement>["formAction"];
}) {
  const reduced = useReducedMotionPreference();
  const [local, setLocal] = useState<ProgressState>(state);

  useEffect(() => setLocal(state), [state]);

  useEffect(() => {
    if (local !== "success" && local !== "error") return;
    const timer = window.setTimeout(() => setLocal("idle"), 1600);
    return () => window.clearTimeout(timer);
  }, [local]);

  const label =
    local === "loading"
      ? loadingLabel
      : local === "success"
        ? successLabel
        : local === "error"
          ? errorLabel
          : (idleLabel ?? children);

  return (
    <button
      type={type}
      formAction={formAction as never}
      disabled={disabled || local === "loading"}
      onClick={onClick}
      className={cn(
        "btn relative inline-flex min-w-[8.5rem] items-center justify-center gap-2 overflow-hidden",
        local === "success" && "border-emerald-300 bg-success-soft text-success",
        local === "error" && "border-rose-300 bg-danger-soft text-danger",
        className,
      )}
      aria-busy={local === "loading"}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={local}
          initial={reduced ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={reduced ? { duration: 0 } : springs.snappy}
          className="inline-flex items-center gap-2"
        >
          {local === "loading" ? (
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
          ) : null}
          {local === "success" ? <Check className="h-4 w-4" aria-hidden /> : null}
          {local === "error" ? <X className="h-4 w-4" aria-hidden /> : null}
          {label}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
