"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotionPreference } from "./use-reduced-motion";

const HOLD_MS = 900;

export function HoldToConfirm({
  label,
  onConfirm,
  className,
  disabled = false,
}: {
  label: string;
  onConfirm: () => void | Promise<void>;
  className?: string;
  disabled?: boolean;
}) {
  const reduced = useReducedMotionPreference();
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const raf = useRef<number | null>(null);
  const start = useRef<number | null>(null);
  const active = useRef(false);

  function clear() {
    active.current = false;
    start.current = null;
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
    setHolding(false);
    setProgress(0);
  }

  function tick(now: number) {
    if (!active.current || start.current == null) return;
    const next = Math.min(1, (now - start.current) / HOLD_MS);
    setProgress(next);
    if (next >= 1) {
      clear();
      void onConfirm();
      return;
    }
    raf.current = requestAnimationFrame(tick);
  }

  function begin() {
    if (disabled) return;
    if (reduced) return; // dialog fallback should be used
    active.current = true;
    setHolding(true);
    start.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  }

  useEffect(() => () => clear(), []);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={`${label} — hold to confirm`}
      onPointerDown={begin}
      onPointerUp={clear}
      onPointerLeave={clear}
      onPointerCancel={clear}
      onBlur={clear}
      onKeyDown={(event) => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          begin();
        }
      }}
      onKeyUp={clear}
      className={cn(
        "relative overflow-hidden rounded-full border border-rose-300 bg-danger-soft px-4 py-2 text-sm font-semibold text-danger",
        disabled && "opacity-50",
        className,
      )}
    >
      <motion.span
        aria-hidden
        className="absolute inset-y-0 left-0 bg-rose-200/80"
        style={{ width: `${progress * 100}%` }}
      />
      <span className="relative z-10">
        {holding ? "Keep holding…" : label}
      </span>
    </button>
  );
}
