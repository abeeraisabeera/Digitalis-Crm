"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion } from "motion/react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { springs } from "./animation-variants";
import { useReducedMotionPreference } from "./use-reduced-motion";

export function ExpandableSearch({
  name = "q",
  defaultValue = "",
  placeholder = "Search…",
  className,
}: {
  name?: string;
  defaultValue?: string;
  placeholder?: string;
  className?: string;
}) {
  const reduced = useReducedMotionPreference();
  const [open, setOpen] = useState(Boolean(defaultValue));
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  return (
    <div className={cn("relative flex shrink-0 items-center justify-end", className)}>
      <motion.div
        animate={{ width: open ? 260 : 40 }}
        transition={reduced ? { duration: 0 } : springs.soft}
        className="overflow-hidden"
      >
        {open ? (
          <div className="search-expand">
            <Search className="search-expand-icon" aria-hidden />
            <input
              ref={inputRef}
              id={inputId}
              name={name}
              defaultValue={defaultValue}
              placeholder={placeholder}
              className="search-expand-input"
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setOpen(false);
                }
              }}
            />
            <button
              type="button"
              aria-label="Collapse search"
              className="search-expand-clear"
              onClick={() => setOpen(false)}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            aria-label="Open search"
            aria-expanded={false}
            onClick={() => setOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-ink-soft shadow-sm transition hover:bg-surface-muted hover:text-ink"
          >
            <Search className="h-4 w-4" />
          </button>
        )}
      </motion.div>
      {!open && defaultValue ? (
        <input type="hidden" name={name} value={defaultValue} />
      ) : null}
    </div>
  );
}
