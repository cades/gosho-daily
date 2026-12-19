"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { previousPageIsInApp } from "./entryPage";

export function BackLink() {
  const router = useRouter();
  return (
    <Link
      href="/"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        if (!previousPageIsInApp()) return;
        event.preventDefault();
        router.back();
      }}
      className="-mx-2 inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      返回
    </Link>
  );
}
