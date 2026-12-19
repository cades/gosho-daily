import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function SettingsSubpage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-6 pb-8">
      <div>
        <Link
          href="/settings"
          className="-mx-2 inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          設定
        </Link>
        <h1 className="mt-1 font-serif text-2xl font-bold text-foreground">{title}</h1>
      </div>
      {children}
    </div>
  );
}
