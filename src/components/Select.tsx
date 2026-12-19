import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { fieldClass } from "./styles";

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <span className="relative flex w-fit items-center">
      <select
        {...props}
        className={`${fieldClass} appearance-none pr-10 ${className ?? ""}`}
      />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 size-4 text-muted-foreground"
      />
    </span>
  );
}
