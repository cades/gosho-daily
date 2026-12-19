import Link from "next/link";
import type { ReactNode } from "react";

export function ForwardLink({
  href,
  className = "",
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex min-h-11 items-center justify-between gap-3 rounded-[10px] bg-muted px-4 py-2 text-[0.9375rem] hover:text-accent ${className}`}
    >
      <span>{children}</span>
      <span aria-hidden="true" className="text-lg leading-none text-accent">
        ›
      </span>
    </Link>
  );
}
