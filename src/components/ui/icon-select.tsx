"use client";

import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ChangeEventHandler,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowDownWideNarrow,
  ArrowLeftRight,
  Ban,
  Building2,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  CircleDashed,
  CircleDot,
  Clock3,
  Ghost,
  Handshake,
  Link2,
  Mail,
  MessageSquare,
  PauseCircle,
  Sparkles,
  UserMinus,
  UserX,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = {
  ArrowDownWideNarrow,
  ArrowLeftRight,
  Ban,
  Building2,
  CalendarDays,
  CalendarRange,
  CircleDashed,
  CircleDot,
  Clock3,
  Ghost,
  Handshake,
  Link2,
  Mail,
  MessageSquare,
  PauseCircle,
  Sparkles,
  UserMinus,
  UserX,
} as const satisfies Record<string, LucideIcon>;

export type IconSelectName = keyof typeof ICONS;

const CLIENT_STATUS_ICONS: Record<string, IconSelectName> = {
  Retainer: "Sparkles",
  "Active Client": "CircleDot",
  "One-Off": "Handshake",
  "Bid Sent": "Mail",
  Reviewing: "CircleDashed",
  "Warm Lead": "CircleDot",
  "On-Hold": "PauseCircle",
  "Web Down": "Ban",
  Follow: "CircleDashed",
  Fallow: "CircleDashed",
  "Red Flags": "Ban",
  Ghosted: "Ghost",
  Lost: "UserMinus",
};

const COLD_STATUS_ICONS: Record<string, IconSelectName> = {
  Retainer: "Sparkles",
  Converted: "Handshake",
  Connected: "Link2",
  "Invite Sent": "Mail",
  Unengaged: "CircleDashed",
  "On-Hold": "PauseCircle",
  Ghosted: "Ghost",
  Lost: "UserX",
};

export type IconSelectMap = "clientStatus" | "coldStatus";

function resolveMappedIcon(
  map: IconSelectMap | undefined,
  selected: string,
  fallback: IconSelectName,
): IconSelectName {
  if (map === "clientStatus") {
    return selected === "all"
      ? "CircleDot"
      : (CLIENT_STATUS_ICONS[selected] ?? "CircleDot");
  }
  if (map === "coldStatus") {
    return COLD_STATUS_ICONS[selected] ?? "CircleDashed";
  }
  return fallback;
}

function optionsFromChildren(children: ReactNode) {
  const options: { value: string; label: string }[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement<{ value?: string | number; children?: ReactNode }>(child)) {
      return;
    }
    if (child.type !== "option") return;
    const value = String(child.props.value ?? "");
    const label = String(child.props.children ?? value);
    options.push({ value, label });
  });
  return options;
}

export function IconSelect({
  name,
  defaultValue,
  value,
  onChange,
  disabled,
  icon,
  iconMap,
  children,
  className,
  controlClassName,
  compact = false,
  "aria-label": ariaLabel,
}: {
  name?: string;
  defaultValue?: string;
  value?: string;
  onChange?: ChangeEventHandler<HTMLSelectElement>;
  disabled?: boolean;
  icon: IconSelectName;
  iconMap?: IconSelectMap;
  children: ReactNode;
  className?: string;
  controlClassName?: string;
  compact?: boolean;
  "aria-label"?: string;
}) {
  const isControlled = value !== undefined;
  const options = optionsFromChildren(children);
  const [localValue, setLocalValue] = useState(defaultValue ?? options[0]?.value ?? "");
  const selected = isControlled ? value : localValue;
  const selectedOption =
    options.find((option) => option.value === selected) ?? options[0];
  const TriggerIcon = ICONS[resolveMappedIcon(iconMap, selected, icon)];

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    flipUp: boolean;
  } | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  function placeMenu() {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const flipUp = window.innerHeight - rect.bottom < 260;
    const width = Math.max(rect.width, 220);
    const left = Math.min(
      Math.max(8, rect.left),
      window.innerWidth - width - 8,
    );
    setCoords({
      top: flipUp ? rect.top - 8 : rect.bottom + 8,
      left,
      width,
      flipUp,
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
  }, [open, options.length]);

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

  function commit(next: string) {
    if (!isControlled) setLocalValue(next);
    setOpen(false);
    if (onChange) {
      const event = {
        target: { value: next, name: name ?? "" },
        currentTarget: { value: next, name: name ?? "", form: rootRef.current?.closest("form") },
      } as unknown as ChangeEvent<HTMLSelectElement>;
      onChange(event);
    }
  }

  const menu =
    open && coords && mounted
      ? createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            style={{
              position: "fixed",
              top: coords.flipUp ? undefined : coords.top,
              bottom: coords.flipUp
                ? window.innerHeight - coords.top
                : undefined,
              left: coords.left,
              width: coords.width,
              zIndex: 90,
            }}
            className="select-menu"
          >
            {options.map((option) => {
              const OptionIcon =
                ICONS[resolveMappedIcon(iconMap, option.value, icon)];
              const active = option.value === selected;
              return (
                <button
                  key={option.value || "__empty"}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={cn("select-menu-item", active && "is-active")}
                  onClick={() => commit(option.value)}
                >
                  <OptionIcon className="select-menu-item-icon" aria-hidden />
                  <span className="truncate">{option.label}</span>
                </button>
              );
            })}
          </div>,
          document.body,
        )
      : null;

  return (
    <div
      ref={rootRef}
      className={cn("select-shell", compact && "select-shell-compact", className)}
    >
      {name ? <input type="hidden" name={name} value={selected} /> : null}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        className={cn(
          "select-trigger",
          open && "is-open",
          controlClassName,
        )}
        onClick={() => {
          if (disabled) return;
          setOpen((value) => !value);
        }}
      >
        <TriggerIcon className="select-trigger-icon" aria-hidden />
        <span className="select-trigger-label truncate">
          {selectedOption?.label ?? "Select…"}
        </span>
        <ChevronDown
          className={cn("select-trigger-chevron", open && "is-open")}
          aria-hidden
        />
      </button>
      {menu}
    </div>
  );
}
