import type { FigureBlockOf } from "~/gosho-db/content";

import { useExplanation } from "../FigureSheets";
import { GiftIcon } from "../gifts/GiftIcon";
import { BlockHeading } from "./BlockHeading";
import { termMarkClass } from "./styles";

type Things = FigureBlockOf<"things">;
type Thing = Things["items"][number];

const giftCellClass =
  "flex w-full flex-col items-center gap-0.5 text-center text-sm leading-[1.125rem]";
const giftRowClass =
  "flex min-h-11 w-full items-center gap-2 text-left text-[0.9375rem] leading-[1.35]";

function Gift({
  thing,
  isBesideText,
}: {
  thing: Thing;
  isBesideText: boolean;
}) {
  const open = useExplanation()(thing);
  const layoutClass = isBesideText ? giftRowClass : giftCellClass;
  const content = (
    <>
      <GiftIcon name={thing.name} />
      <span className="min-w-0">
        <span className={`block text-balance ${open ? termMarkClass : ""}`}>
          {thing.name}
        </span>
        {thing.amount && (
          <span className="block text-balance font-serif font-bold">
            {thing.amount}
          </span>
        )}
      </span>
    </>
  );
  if (!open) return <div className={layoutClass}>{content}</div>;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={open}
      className={`${layoutClass} hover:text-accent`}
    >
      {content}
    </button>
  );
}

const MOST_GIFTS_BESIDE_THEIR_TEXT = 2;

const GRID_COLUMNS = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
} as const;

function giftColumns(gifts: number): keyof typeof GRID_COLUMNS {
  if (gifts === 1 || gifts === 2 || gifts === 4) return gifts;
  return gifts <= 6 ? 3 : 4;
}

function Gifts({ items, partial }: Pick<Things, "items" | "partial">) {
  const isBesideText = items.length <= MOST_GIFTS_BESIDE_THEIR_TEXT;
  const columns = giftColumns(items.length);
  return (
    <ul
      className={`grid gap-x-1 gap-y-2 rounded-[10px] bg-figure-fill p-2 ${GRID_COLUMNS[columns]}`}
    >
      {items.map((thing, index) => (
        <li key={index}>
          <Gift thing={thing} isBesideText={isBesideText} />
        </li>
      ))}
      {partial && (
        <li className="col-span-full -mt-2 pr-1 text-right text-xs leading-4 text-foreground/75">
          這裡沒有列出全部
        </li>
      )}
    </ul>
  );
}

const coverClass =
  "relative block h-24 rounded-[2px_1px_1px_2px] bg-book-cover shadow-[2px_2px_0_-0.5px_var(--border),0_3px_6px_-2px_rgb(0_0_0/0.4)]";
const bindingClass =
  "after:absolute after:inset-y-0 after:right-[5px] after:w-[3px] after:bg-[image:repeating-linear-gradient(#fff9_0_1px,transparent_1px_23px),linear-gradient(90deg,transparent_2px,#fff6_2px)]";

const MOST_BOOKS_BESIDE_THEIR_AMOUNT = 2;

function Book({
  thing,
  isBesideAmount,
}: {
  thing: Thing;
  isBesideAmount: boolean;
}) {
  const open = useExplanation()(thing);
  const long = thing.name.length > 5;
  const content = (
    <>
      <span
        className={`${coverClass} ${bindingClass} ${isBesideAmount ? "w-[54px] shrink-0" : "w-full"}`}
      >
        <span
          className={`absolute left-1 right-[11px] top-[5px] flex min-h-[74px] items-center justify-center rounded-[1px] bg-book-slip py-1 font-serif font-bold tracking-[0.02em] text-book-slip-ink [writing-mode:vertical-rl] ${
            long
              ? "h-[86px] text-xs leading-[1.15]"
              : "text-[0.8125rem] leading-[1.15]"
          }`}
        >
          {thing.name}
        </span>
      </span>
      {thing.amount && (
        <span
          data-amount={isBesideAmount ? "beside" : "below"}
          className={
            isBesideAmount
              ? "min-w-0 text-balance font-serif text-[0.9375rem] font-bold leading-[1.35]"
              : "mt-1.5 block text-center text-xs leading-[1.125rem] text-muted-foreground"
          }
        >
          {thing.amount}
        </span>
      )}
    </>
  );
  const layoutClass = isBesideAmount
    ? "flex w-full items-center gap-2.5 text-left"
    : "block w-full";
  if (!open) return <div className={layoutClass}>{content}</div>;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={open}
      className={`${layoutClass} hover:-translate-y-0.5 motion-safe:transition-transform`}
    >
      {content}
    </button>
  );
}

function Books({ items, partial }: Pick<Things, "items" | "partial">) {
  const isBesideAmount = items.length <= MOST_BOOKS_BESIDE_THEIR_AMOUNT;
  return (
    <ul className="flex items-start gap-1.5">
      {items.map((thing, index) => (
        <li
          key={index}
          className={`min-w-0 flex-1 ${isBesideAmount ? "" : "max-w-[54px]"}`}
        >
          <Book thing={thing} isBesideAmount={isBesideAmount} />
        </li>
      ))}
      {partial && (
        <li className="flex h-24 w-[18px] shrink-0 items-center justify-center text-xs tracking-[0.05em] text-muted-foreground [writing-mode:vertical-rl]">
          沒有列出全部
        </li>
      )}
    </ul>
  );
}

export function ThingsBlock({
  block: { heading, look, items, partial },
}: {
  block: Things;
}) {
  const List = look === "gift" ? Gifts : Books;
  return (
    <div>
      <BlockHeading text={heading} />
      <List items={items} partial={partial} />
    </div>
  );
}
