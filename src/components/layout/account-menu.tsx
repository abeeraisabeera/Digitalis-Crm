"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CircleHelp, LogOut, Settings, UserRound } from "lucide-react";

export function AccountMenu({
  userName,
  userEmail,
  signOutAction,
}: {
  userName?: string | null;
  userEmail?: string | null;
  signOutAction: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const initial = (userName ?? userEmail ?? "D").slice(0, 1).toUpperCase();

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((value) => !value)}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-sm font-semibold text-brand-strong shadow-sm transition hover:bg-brand-soft"
      >
        {initial}
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_16px_40px_rgba(28,43,51,0.12)]"
        >
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-sm font-semibold text-ink">
              {userName ?? "Account"}
            </p>
            {userEmail ? (
              <p className="truncate text-xs text-ink-soft">{userEmail}</p>
            ) : null}
          </div>

          <div className="p-1.5">
            <Link
              href="/settings"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-surface-muted"
            >
              <UserRound className="h-4 w-4 text-ink-soft" />
              Account
            </Link>
            <Link
              href="/settings"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-surface-muted"
            >
              <Settings className="h-4 w-4 text-ink-soft" />
              Settings
            </Link>
            <a
              href="mailto:support@digitalis.local?subject=Digitalis%20CRM%20help"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-surface-muted"
            >
              <CircleHelp className="h-4 w-4 text-ink-soft" />
              Help
            </a>
            <form action={signOutAction}>
              <button
                type="submit"
                role="menuitem"
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-danger hover:bg-danger-soft"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
