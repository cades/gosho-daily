"use client";

import { Award, BookOpen, CalendarDays, PenLine, Settings } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  NAV_ITEMS,
  activeNavHref,
  isReadingRoute,
  isSettingsRoute,
} from "./nav";
import type { NavItem } from "./nav";

const ICONS: Record<NavItem["href"], LucideIcon> = {
  "/": BookOpen,
  "/timeline": CalendarDays,
  "/notes": PenLine,
  "/badges": Award,
};

const TITLE = "御書每日研讀";

export function AppNav() {
  const pathname = usePathname();
  const active = activeNavHref(pathname);
  const gearClass = `p-1 ${isSettingsRoute(pathname) ? "text-accent" : "text-muted-foreground hover:text-foreground"}`;
  const gearCurrent = isSettingsRoute(pathname) ? "page" : undefined;

  return (
    <>
      {!isReadingRoute(pathname) && (
        <header className="flex items-center justify-between border-b border-border bg-nav px-4 py-3 md:hidden">
          <span className="font-serif text-lg font-bold text-foreground">
            {TITLE}
          </span>
          <Link
            href="/settings"
            prefetch={pathname !== "/settings"}
            aria-label="設定"
            aria-current={gearCurrent}
            className={gearClass}
          >
            <Settings size={22} />
          </Link>
        </header>
      )}
      <header className="hidden items-center justify-between border-b border-border bg-nav px-6 py-3 md:flex">
        <span className="font-serif text-lg font-bold text-foreground">
          {TITLE}
        </span>
        <nav aria-label="主要導覽" className="flex items-center gap-6">
          {NAV_ITEMS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              prefetch={pathname !== href}
              aria-current={active === href ? "page" : undefined}
              className={`text-sm ${active === href ? "text-accent" : "text-foreground hover:text-accent"}`}
            >
              {label}
            </Link>
          ))}
          <Link
            href="/settings"
            prefetch={pathname !== "/settings"}
            aria-label="設定"
            aria-current={gearCurrent}
            className={gearClass}
          >
            <Settings size={20} />
          </Link>
        </nav>
      </header>
      <nav
        aria-label="主要導覽"
        className="fixed inset-x-0 bottom-0 z-10 flex border-t border-border bg-nav pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {NAV_ITEMS.map(({ href, label }) => {
          const Icon = ICONS[href];
          return (
            <Link
              key={href}
              href={href}
              prefetch={pathname !== href}
              aria-current={active === href ? "page" : undefined}
              className={`flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs ${active === href ? "text-accent" : "text-muted-foreground"}`}
            >
              <Icon size={22} />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
