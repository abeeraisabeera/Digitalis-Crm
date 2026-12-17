"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Building2,
  ChartColumnIncreasing,
  LayoutDashboard,
  MapPin,
  Menu,
  Settings,
  Snowflake,
  Upload,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { springs } from "@/components/animations/animation-variants";
import { useReducedMotionPreference } from "@/components/animations/use-reduced-motion";

const clientBookLinks = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/companies", label: "Companies", icon: Building2 },
  { href: "/addresses", label: "Address Audit", icon: MapPin },
  { href: "/imports", label: "Imports", icon: Upload },
  { href: "/analytics", label: "Analytics", icon: ChartColumnIncreasing },
  { href: "/settings", label: "Settings", icon: Settings },
];

const coldLinks = [
  { href: "/cold-pipeline", label: "Cold Pipeline", icon: Snowflake },
];

export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotionPreference();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label="Open navigation"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink"
      >
        <Menu className="h-5 w-5" />
      </button>

      <AnimatePresence>
        {open ? (
          <div className="fixed inset-0 z-[100]">
            <motion.button
              type="button"
              aria-label="Close navigation"
              className="absolute inset-0 bg-[rgba(28,43,51,0.4)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              initial={reduced ? false : { x: "-100%" }}
              animate={{ x: 0 }}
              exit={reduced ? undefined : { x: "-100%" }}
              transition={reduced ? { duration: 0 } : springs.soft}
              className="absolute inset-y-0 left-0 flex w-[min(86vw,20rem)] flex-col bg-surface p-4 shadow-xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="font-display text-2xl">Digitalis</p>
                  <p className="text-xs text-ink-soft">Client Intelligence CRM</p>
                </div>
                <button
                  type="button"
                  aria-label="Close navigation"
                  className="rounded-xl border border-line p-2"
                  onClick={() => setOpen(false)}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mb-1 px-2 text-[0.65rem] font-semibold tracking-wide text-ink-soft uppercase">
                Client Book
              </p>
              <nav className="flex flex-col gap-1">
                {clientBookLinks.map((link) => {
                  const Icon = link.icon;
                  const active =
                    link.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                        active
                          ? "bg-brand-soft text-brand-strong"
                          : "text-ink-soft hover:bg-surface-muted",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {link.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="my-3 border-t border-line" />
              <p className="mb-1 px-2 text-[0.65rem] font-semibold tracking-wide text-ink-soft uppercase">
                Cold Pipeline
              </p>
              <nav className="flex flex-col gap-1">
                {coldLinks.map((link) => {
                  const Icon = link.icon;
                  const active = pathname.startsWith(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                        active
                          ? "bg-brand-soft text-brand-strong"
                          : "text-ink-soft hover:bg-surface-muted",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {link.label}
                    </Link>
                  );
                })}
              </nav>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
