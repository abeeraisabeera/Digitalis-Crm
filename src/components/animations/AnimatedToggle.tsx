"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { springs } from "./animation-variants";
import { useReducedMotionPreference } from "./use-reduced-motion";

export function AnimatedToggle({
  pressed,
  onPressedChange,
  label,
  className,
}: {
  pressed: boolean;
  onPressedChange: (next: boolean) => void;
  label: string;
  className?: string;
}) {
  const reduced = useReducedMotionPreference();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={pressed}
      aria-label={label}
      onClick={() => onPressedChange(!pressed)}
      onKeyDown={(event) => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          onPressedChange(!pressed);
        }
      }}
      className={cn(
        "relative inline-flex h-8 w-14 items-center rounded-full border transition-colors",
        pressed
          ? "border-brand bg-brand"
          : "border-line bg-surface-muted",
        className,
      )}
    >
      <motion.span
        layout
        transition={reduced ? { duration: 0 } : springs.snappy}
        animate={
          reduced
            ? { x: pressed ? 26 : 2, scaleX: 1 }
            : {
                x: pressed ? 26 : 2,
                scaleX: [1, 0.82, 1],
              }
        }
        className="inline-block h-6 w-6 rounded-full bg-white shadow-sm"
      />
    </button>
  );
}
