import { pageLabel } from "~/content/labels";
import type { OutlineEntry } from "~/reading/load";

import { Markdown } from "./Markdown";

export function OutlineMap({ outline }: { outline: OutlineEntry[] }) {
  if (outline.length === 0) return null;
  const marksCurrent = outline.some((item) => !item.inReading);
  return (
    <section aria-labelledby="outline-heading">
      <ol className="mt-2 divide-y divide-border rounded-lg border border-border bg-card">
        {outline.map((item, index) => {
          const current = marksCurrent && item.inReading;
          return (
            <li
              key={`${item.firstParagraphId}-${index}`}
              aria-current={current ? "true" : undefined}
              className={`grid gap-1 px-4 py-3 ${
                current ? "border-l-4 border-l-accent bg-muted" : ""
              }`}
            >
              <div>
                <p className="font-medium">
                  {item.label}
                  {current && (
                    <span className="ml-2 whitespace-nowrap rounded bg-accent px-1.5 py-0.5 align-middle text-xs text-accent-foreground">
                      這一段
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {pageLabel(item.volume, [item.firstPage, item.lastPage])}
                </p>
              </div>
              <div className="text-[0.95rem]">
                <Markdown text={item.summary} />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
