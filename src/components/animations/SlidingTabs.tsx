"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { springs } from "./animation-variants";
import { useReducedMotionPreference } from "./use-reduced-motion";

export type SlidingTab = {
  id: string;
  label: React.ReactNode;
  href?: string;
};

export function SlidingTabs({
  tabs,
  activeId,
  onChange,
  className,
  renderTab,
}: {
  tabs: SlidingTab[];
  activeId: string;
  onChange?: (id: string) => void;
  className?: string;
  renderTab?: (tab: SlidingTab, active: boolean) => React.ReactNode;
}) {
  const reduced = useReducedMotionPreference();
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  function measure() {
    const root = listRef.current;
    if (!root) return;
    const active = root.querySelector<HTMLElement>(`[data-tab-id="${activeId}"]`);
    if (!active) return;
    setIndicator({ left: active.offsetLeft, width: active.offsetWidth });
  }

  useLayoutEffect(() => {
    measure();
  }, [activeId, tabs]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [activeId, tabs]);

  return (
    <div
      ref={listRef}
      className={cn("relative flex flex-wrap gap-1", className)}
      role="tablist"
    >
      <motion.span
        aria-hidden
        className="pointer-events-none absolute top-0 bottom-0 rounded-full bg-brand-soft"
        animate={{ left: indicator.left, width: indicator.width }}
        transition={reduced ? { duration: 0 } : springs.soft}
      />
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        const content = renderTab ? (
          renderTab(tab, active)
        ) : (
          <button
            type="button"
            role="tab"
            aria-selected={active}
            data-tab-id={tab.id}
            onClick={() => onChange?.(tab.id)}
            className={cn(
              "relative z-10 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              active ? "text-brand-strong" : "text-ink-soft hover:text-ink",
            )}
          >
            {tab.label}
          </button>
        );
        return (
          <div key={tab.id} data-tab-id={tab.id} className="relative z-10">
            {content}
          </div>
        );
      })}
    </div>
  );
}
