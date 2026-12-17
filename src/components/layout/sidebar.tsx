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
  Snowflake,
  Upload,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const clientBookLinks = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/companies", label: "Companies", icon: Building2 },
  { href: "/addresses", label: "Address Audit", icon: MapPin },
  { href: "/imports", label: "Imports", icon: Upload },
  { href: "/analytics", label: "Analytics", icon: ChartColumnIncreasing },
  { href: "/settings", label: "Settings", icon: Settings },
];

const coldPipelineLinks = [
  { href: "/cold-pipeline", label: "Prospects", icon: Snowflake },
];

const STORAGE_KEY = "digitalis-sidebar-collapsed";

function NavLink({
  href,
  label,
  icon: Icon,
  collapsed,
  active,
}: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  collapsed: boolean;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      title={label}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
        collapsed && "justify-center px-2",
        active
          ? "bg-brand-soft text-brand-strong"
          : "text-ink-soft hover:bg-surface-muted hover:text-ink",
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {!collapsed ? <span>{label}</span> : null}
    </Link>
  );
}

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

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
        {!collapsed ? (
          <p className="mb-1 px-3 text-[0.65rem] font-semibold tracking-wide text-ink-soft uppercase">
            Client Book
          </p>
        ) : null}
        {clientBookLinks.map((link) => {
          const active =
            link.href === "/"
              ? pathname === "/"
              : pathname.startsWith(link.href);
          return (
            <NavLink
              key={link.href}
              {...link}
              collapsed={collapsed}
              active={active}
            />
          );
        })}

        <div className={cn("my-3 border-t border-line", collapsed && "mx-2")} />

        {!collapsed ? (
          <p className="mb-1 px-3 text-[0.65rem] font-semibold tracking-wide text-ink-soft uppercase">
            Cold Pipeline
          </p>
        ) : null}
        {coldPipelineLinks.map((link) => {
          const active = pathname.startsWith(link.href);
          return (
            <NavLink
              key={link.href}
              {...link}
              collapsed={collapsed}
              active={active}
            />
          );
        })}
      </nav>
    </aside>
  );
}
