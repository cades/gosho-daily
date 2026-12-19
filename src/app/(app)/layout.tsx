import type { ReactNode } from "react";

import { AppNav } from "~/components/shell/AppNav";
import { ShellContent } from "~/components/shell/ShellContent";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <AppNav />
      <ShellContent>{children}</ShellContent>
    </div>
  );
}
