"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";

import { rememberEntryPage } from "./entryPage";
import { isEntityRoute, isReadingRoute } from "./nav";

function contentWidth(pathname: string): string {
  if (isReadingRoute(pathname)) return "";
  return isEntityRoute(pathname)
    ? "mx-auto max-w-[640px] px-4 pt-3 lg:max-w-[960px]"
    : "mx-auto max-w-[640px] px-4 pt-6";
}

export function ShellContent({ children }: { children: ReactNode }) {
  const width = contentWidth(usePathname());
  useEffect(rememberEntryPage, []);
  return (
    <div className="pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
      <div className={width}>{children}</div>
    </div>
  );
}
