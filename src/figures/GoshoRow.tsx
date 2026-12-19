"use client";

import Link from "next/link";
import { formatDateShort, writtenParts } from "~/orientation/dates";
import { useSources } from "~/reading/components/SourceContext";

import type { FigureBlockOf } from "~/gosho-db/content";

import { CurrentTag } from "./CurrentTag";
import { recipientFitsBeside, recipientOf } from "./rowsOnCard";

export type GoshoItem = Omit<
  FigureBlockOf<"gosho_list">["items"][number],
  "sources"
>;

const rowClass = "grid min-h-11 items-center gap-2 py-1.5 leading-snug";
const DATED_COLUMNS =
  "grid-cols-[minmax(4.75rem,max-content)_minmax(0,1fr)_auto]";
const UNDATED_COLUMNS = "grid-cols-[minmax(0,1fr)_auto]";

function writtenDate({ written }: GoshoItem): string {
  const parts = writtenParts(written);
  if (!parts) return "日期不詳";
  return parts.month === null ? `${parts.year} 年` : formatDateShort(parts);
}

function RowContent({ item, hasDate }: { item: GoshoItem; hasDate: boolean }) {
  const recipient = recipientOf(item);
  const isBeside = recipientFitsBeside(item, hasDate);
  return (
    <>
      {hasDate && (
        <span
          className={`whitespace-nowrap text-[0.8125rem] tabular-nums text-muted-foreground ${
            item.written.leapMonth ? "tracking-tighter" : ""
          }`}
        >
          {writtenDate(item)}
        </span>
      )}
      <span className="text-pretty text-[0.9375rem]">
        <span className={`text-pretty ${item.current ? "font-bold" : ""}`}>
          〈{item.title}〉
        </span>
        {item.current && (
          <span className="ml-0.5">
            <CurrentTag>本篇</CurrentTag>
          </span>
        )}
        {recipient && !isBeside && (
          <span
            data-recipient="below"
            className="block pl-[0.5em] text-xs text-muted-foreground"
          >
            {recipient}
          </span>
        )}
        {item.note && (
          <span className="block pl-[0.5em] text-[0.8125rem] text-muted-foreground">
            {item.note}
          </span>
        )}
      </span>
      {recipient && isBeside && (
        <span
          data-recipient="beside"
          className="whitespace-nowrap text-right text-xs text-muted-foreground"
        >
          {recipient}
        </span>
      )}
    </>
  );
}

export function GoshoRow({
  item,
  hasDate = true,
}: {
  item: GoshoItem;
  hasDate?: boolean;
}) {
  const { goshoHref } = useSources();
  const href = item.current ? null : goshoHref(item.goshoId);
  const className = `${rowClass} ${hasDate ? DATED_COLUMNS : UNDATED_COLUMNS}`;
  return (
    <li>
      {href ? (
        <Link href={href} className={`${className} hover:text-accent`}>
          <RowContent item={item} hasDate={hasDate} />
        </Link>
      ) : (
        <div
          className={className}
          aria-current={item.current ? "true" : undefined}
        >
          <RowContent item={item} hasDate={hasDate} />
        </div>
      )}
    </li>
  );
}
