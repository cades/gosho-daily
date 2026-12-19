import type { ReactNode } from "react";

export function UnderReviewNote({ children }: { children: ReactNode }) {
  return (
    <p role="note" className="mt-3 text-sm text-muted-foreground">
      <span className="mr-2 whitespace-nowrap rounded border border-warning bg-warning/10 px-1.5 py-0.5 text-xs font-medium text-warning">
        審稿中
      </span>
      {children}
    </p>
  );
}
