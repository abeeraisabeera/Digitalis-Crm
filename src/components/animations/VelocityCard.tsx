"use client";

import { useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import { cn } from "@/lib/utils";
import { useIsTouchDevice, useReducedMotionPreference } from "./use-reduced-motion";

export function VelocityCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotionPreference();
  const touch = useIsTouchDevice();
  const ref = useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 200, damping: 20 });
  const sry = useSpring(ry, { stiffness: 200, damping: 20 });
  const transform = useMotionTemplate`perspective(800px) rotateX(${srx}deg) rotateY(${sry}deg)`;

  function onMove(event: React.MouseEvent<HTMLDivElement>) {
    if (reduced || touch || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    ry.set((px - 0.5) * 4);
    rx.set((0.5 - py) * 4);
  }

  function onLeave() {
    rx.set(0);
    ry.set(0);
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={reduced || touch ? undefined : { transform }}
      className={cn("will-change-transform", className)}
    >
      {children}
    </motion.div>
  );
}
