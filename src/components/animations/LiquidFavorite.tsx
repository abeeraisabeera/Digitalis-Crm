"use client";

import { useTransition } from "react";
import { motion } from "motion/react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { springs } from "./animation-variants";
import { useReducedMotionPreference } from "./use-reduced-motion";

export function LiquidFavorite({
  active,
  onToggle,
  label = "Favourite",
  disabled = false,
}: {
  active: boolean;
  onToggle: () => void | Promise<void>;
  label?: string;
  disabled?: boolean;
}) {
  const reduced = useReducedMotionPreference();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={disabled || pending}
      aria-pressed={active}
      aria-label={active ? `Remove ${label}` : `Add ${label}`}
      onClick={() => {
        startTransition(async () => {
          await onToggle();
        });
      }}
      className={cn(
        "relative inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border transition",
        active
          ? "border-rose-300 bg-rose-50 text-rose-600"
          : "border-line bg-surface text-ink-soft hover:bg-surface-muted",
      )}
    >
      <motion.span
        aria-hidden
        className="absolute inset-x-0 bottom-0 bg-rose-200/70"
        initial={false}
        animate={{ height: active ? "100%" : "0%" }}
        transition={reduced ? { duration: 0 } : springs.soft}
      />
      <motion.span
        animate={
          reduced
            ? undefined
            : active
              ? { scale: [1, 1.2, 1] }
              : { scale: 1 }
        }
        transition={springs.snappy}
        className="relative z-10"
      >
        <Heart className={cn("h-4 w-4", active && "fill-current")} />
      </motion.span>
    </button>
  );
}
