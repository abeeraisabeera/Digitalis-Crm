"use client";

import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { fadeSlide, springs } from "./animation-variants";
import { useReducedMotionPreference } from "./use-reduced-motion";

export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-xl bg-gradient-to-r from-surface-muted via-line/40 to-surface-muted bg-[length:200%_100%]",
        className,
      )}
    />
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-4" aria-hidden>
      {Array.from({ length: rows }).map((_, index) => (
        <SkeletonBlock key={index} className="h-10 w-full" />
      ))}
    </div>
  );
}

export function KpiSkeleton() {
  return <SkeletonBlock className="h-24 w-full" />;
}

export function SkeletonHandoff({
  loading,
  skeleton,
  children,
  className,
}: {
  loading: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotionPreference();

  return (
    <div className={cn("relative min-h-[3rem]", className)}>
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="skeleton"
            initial={reduced ? false : fadeSlide.initial}
            animate={fadeSlide.animate}
            exit={fadeSlide.exit}
            transition={reduced ? { duration: 0 } : springs.gentle}
          >
            {skeleton}
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={reduced ? false : fadeSlide.initial}
            animate={fadeSlide.animate}
            exit={fadeSlide.exit}
            transition={reduced ? { duration: 0 } : springs.gentle}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
