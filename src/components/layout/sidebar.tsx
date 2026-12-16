"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Building2,
  ChartColumnIncreasing,
  LayoutDashboard,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Upload,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/companies", label: "Companies", icon: Building2 },
  { href: "/addresses", label: "Address Audit", icon: MapPin },
  { href: "/imports", label: "Imports", icon: Upload },
  { href: "/analytics", label: "Analytics", icon: ChartColumnIncreasing },
  { href: "/settings", label: "Settings", icon: Settings },
];

const STORAGE_KEY = "digitalis-sidebar-collapsed";

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "1") setCollapsed(true);
    setReady(true);
  }, []);

  function toggle() {
    setCollapsed((value) => {
      const next = !value;
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      return next;
    });
  }

  return (
    <aside
      className={cn(
        "panel sticky top-4 flex h-[calc(100vh-2rem)] shrink-0 flex-col overflow-hidden p-3 transition-[width] duration-200",
        collapsed ? "w-[76px]" : "w-[250px]",
        !ready && "opacity-0",
      )}
    >
      <div
        className={cn(
          "mb-6 flex items-start gap-2",
          collapsed ? "flex-col items-center" : "justify-between px-1",
        )}
      >
        {!collapsed ? (
          <div className="min-w-0 px-1">
            <p className="font-display text-2xl tracking-tight text-ink">Digitalis</p>
            <p className="mt-1 text-sm text-ink-soft">Client Intelligence CRM</p>
          </div>
        ) : (
          <p className="font-display text-lg text-ink" title="Digitalis">
            D
          </p>
        )}

        <button
          type="button"
          onClick={toggle}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft transition hover:bg-surface-muted hover:text-ink"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {links.map((link) => {
          const Icon = link.icon;
          const active =
            link.href === "/"
              ? pathname === "/"
              : pathname.startsWith(link.href);

          return (
            <Link
              key={link.href}
              href={link.href}
              title={link.label}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                collapsed && "justify-center px-2",
                active
                  ? "bg-brand-soft text-brand-strong"
                  : "text-ink-soft hover:bg-surface-muted hover:text-ink",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed ? <span>{link.label}</span> : null}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
