import type { Transition } from "motion/react";

export const springs = {
  snappy: { type: "spring", stiffness: 420, damping: 28 } as Transition,
  soft: { type: "spring", stiffness: 260, damping: 24 } as Transition,
  gentle: { type: "spring", stiffness: 180, damping: 22 } as Transition,
};

export const fadeSlide = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 4 },
};

export const scalePop = {
  initial: { opacity: 0, scale: 0.96 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.98 },
};

export function usePrefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function isCoarsePointer() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: coarse)").matches;
}
