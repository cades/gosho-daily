import type { ReactNode } from "react";

export function CenteredPage({
  title = "御書每日研讀",
  wide = false,
  card = true,
  children,
}: {
  title?: string;
  wide?: boolean;
  card?: boolean;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className={`w-full ${wide ? "max-w-xl" : "max-w-md"}`}>
        <h1 className="text-center font-serif text-2xl font-bold text-foreground">
          {title}
        </h1>
        <div
          className={
            card ? "mt-6 rounded-xl border border-border bg-card p-6" : "mt-6"
          }
        >
          {children}
        </div>
      </div>
    </main>
  );
}
