"use client";

import { useRef } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { cn } from "@/lib/utils";
import { springs } from "./animation-variants";
import { useIsTouchDevice, useReducedMotionPreference } from "./use-reduced-motion";

export function MagneticButton({
  children,
  className,
  href,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  children: React.ReactNode;
  href?: string;
}) {
  const reduced = useReducedMotionPreference();
  const touch = useIsTouchDevice();
  const ref = useRef<HTMLElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 280, damping: 20 });
  const sy = useSpring(y, { stiffness: 280, damping: 20 });

  function onMove(event: React.MouseEvent<HTMLElement>) {
    if (reduced || touch || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    x.set(dx * 0.18);
    y.set(dy * 0.18);
  }

  function onLeave() {
    x.set(0);
    y.set(0);
  }

  const shared = {
    ref: ref as never,
    style: reduced || touch ? undefined : { x: sx, y: sy },
    transition: springs.soft,
    onMouseMove: onMove,
    onMouseLeave: onLeave,
    className: cn(className),
  };

  if (href) {
    return (
      <motion.a href={href} {...shared} aria-label={props["aria-label"]}>
        {children}
      </motion.a>
    );
  }

  return (
    <motion.button
      type={props.type ?? "button"}
      disabled={props.disabled}
      onClick={props.onClick}
      formAction={props.formAction as never}
      name={props.name}
      value={props.value}
      aria-label={props["aria-label"]}
      {...shared}
    >
      {children}
    </motion.button>
  );
}
