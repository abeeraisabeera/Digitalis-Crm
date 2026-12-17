"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { scalePop, springs } from "./animation-variants";
import { useReducedMotionPreference } from "./use-reduced-motion";

export type MenuItem = {
  id: string;
  label: string;
  onSelect?: () => void;
  href?: string;
  destructive?: boolean;
  disabled?: boolean;
};

type MenuCoords = {
  top: number;
  left: number;
  flipUp: boolean;
  alignEnd: boolean;
};

export function AnimatedMenu({
  items,
  label = "Open actions",
  align = "end",
  className,
}: {
  items: MenuItem[];
  label?: string;
  align?: "start" | "end";
  className?: string;
}) {
  const reduced = useReducedMotionPreference();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  function placeMenu() {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const flipUp = window.innerHeight - rect.bottom < 220;
    const menuWidth = menuRef.current?.offsetWidth ?? 176;
    const left =
      align === "end"
        ? Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)
        : Math.max(8, rect.left);

    setCoords({
      top: flipUp ? rect.top - 8 : rect.bottom + 8,
      left: Math.max(8, left),
      flipUp,
      alignEnd: align === "end",
    });
  }

  useLayoutEffect(() => {
    if (!open) return;
    placeMenu();
    window.addEventListener("resize", placeMenu);
    window.addEventListener("scroll", placeMenu, true);
    return () => {
      window.removeEventListener("resize", placeMenu);
      window.removeEventListener("scroll", placeMenu, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-place when open/align change
  }, [open, align, items.length]);

  useEffect(() => {
    if (!open) return;
    function onDoc(event: MouseEvent) {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const menu =
    open && coords && mounted
      ? createPortal(
          <AnimatePresence>
            <motion.div
              ref={menuRef}
              id={menuId}
              role="menu"
              initial={
                reduced
                  ? false
                  : { ...scalePop.initial, y: coords.flipUp ? 4 : -4 }
              }
              animate={scalePop.animate}
              exit={scalePop.exit}
              transition={reduced ? { duration: 0 } : springs.snappy}
              style={{
                position: "fixed",
                top: coords.flipUp ? undefined : coords.top,
                bottom: coords.flipUp
                  ? window.innerHeight - coords.top
                  : undefined,
                left: coords.left,
                zIndex: 80,
              }}
              className={cn(
                "min-w-[11rem] overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-[0_16px_40px_rgba(28,43,51,0.12)]",
                coords.flipUp ? "origin-bottom" : "origin-top",
              )}
            >
              {items.map((item) => {
                const shared = cn(
                  "flex w-full items-center rounded-lg px-3 py-2 text-left text-sm transition",
                  item.destructive
                    ? "text-danger hover:bg-danger-soft"
                    : "text-ink hover:bg-surface-muted",
                  item.disabled && "pointer-events-none opacity-40",
                );
                if (item.href) {
                  return (
                    <a
                      key={item.id}
                      role="menuitem"
                      href={item.href}
                      className={shared}
                      onClick={() => setOpen(false)}
                    >
                      {item.label}
                    </a>
                  );
                }
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    className={shared}
                    onClick={() => {
                      setOpen(false);
                      item.onSelect?.();
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </motion.div>
          </AnimatePresence>,
          document.body,
        )
      : null;

  return (
    <div className={cn("relative inline-flex", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={label}
        onClick={() => {
          setOpen((value) => {
            if (value) setCoords(null);
            return !value;
          });
        }}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition hover:bg-surface-muted hover:text-ink"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {menu}
    </div>
  );
}
