import { useId } from "react";

import type { FigureBlockOf } from "~/gosho-db/content";

import { useFigureSheets } from "../FigureSheets";
import type { GoshoList as SheetList } from "../GoshoListSheet";
import { GoshoRow } from "../GoshoRow";
import { SameDayLine } from "../SameDayLine";
import { formatStay } from "../dates";
import { rowsOnCard } from "../rowsOnCard";
import { sameDay } from "../sameDay";
import { yearDots } from "../yearDots";
import { BlockHeading } from "./BlockHeading";
import { PartialNote } from "./PartialNote";
import { PlaceName } from "./PlaceName";
import { PlaceStrip } from "./PlaceStrip";

type GoshoList = FigureBlockOf<"gosho_list">;
type PlaceGroup = NonNullable<GoshoList["byPlace"]>["groups"][number];
type ListGroup = SheetList["groups"][number];

const STAY_COLORS = [
  "bg-stay-gold text-on-stay-gold",
  "bg-stay-blue text-on-stay-blue",
  "bg-stay-green text-on-stay-green",
];
const LIST_TITLE = "相關的御書";

function YearDots({ items }: { items: GoshoList["items"] }) {
  const line = yearDots(items);
  if (!line) return null;
  return (
    <div aria-hidden="true" className="mb-1 px-[7px]">
      <div className="relative h-4 before:absolute before:-inset-x-[7px] before:top-[7px] before:h-0.5 before:rounded-full before:bg-figure-line">
        {line.dots.map(({ goshoId, current, at }) => (
          <span
            key={goshoId}
            style={{ left: `${at * 100}%` }}
            className={
              current
                ? "absolute top-[1px] z-[1] -ml-[7px] size-3.5 rounded-full bg-accent"
                : "absolute top-[3px] -ml-[5px] size-2.5 rounded-full border-2 border-muted-foreground bg-card"
            }
          />
        ))}
      </div>
      <div className="-mx-[7px] flex justify-between text-xs leading-[1.125rem] text-muted-foreground">
        <span>{line.start}</span>
        <span>{line.end}</span>
      </div>
    </div>
  );
}

function colorClassesOf(places: PlaceGroup[]): string[] {
  const withStay = places.filter(({ from }) => from !== null);
  return places.map(
    (place) =>
      STAY_COLORS[Math.max(withStay.indexOf(place), 0) % STAY_COLORS.length]!,
  );
}

function groupsOf(
  items: GoshoList["items"],
  places: PlaceGroup[],
  colorClasses: string[],
): ListGroup[] {
  return places.map(({ label, from, to, goshoIds }, index) => ({
    label,
    stay:
      from !== null && to !== null
        ? { period: formatStay(from, to), colorClass: colorClasses[index]! }
        : null,
    items: goshoIds.flatMap(
      (id) => items.find(({ goshoId }) => goshoId === id) ?? [],
    ),
  }));
}

function GroupOnCard({
  group,
  hasDates,
}: {
  group: ListGroup;
  hasDates: boolean;
}) {
  const labelId = useId();
  if (group.items.length === 0) return null;
  return (
    <div className={group.label ? "pt-1.5" : ""}>
      {group.label && (
        <p id={labelId}>
          <PlaceName label={group.label} stay={group.stay ?? null} />
        </p>
      )}
      <ul
        aria-labelledby={group.label ? labelId : undefined}
        className="divide-y divide-border"
      >
        {group.items.map((item) => (
          <GoshoRow key={item.goshoId} item={item} hasDate={hasDates} />
        ))}
      </ul>
    </div>
  );
}

export function GoshoListBlock({
  block: { heading, items, partial, byPlace },
}: {
  block: GoshoList;
}) {
  const { openGoshoList } = useFigureSheets();
  const places = byPlace?.groups ?? [];
  const colorClasses = colorClassesOf(places);
  const groups: ListGroup[] = byPlace
    ? groupsOf(items, places, colorClasses)
    : [{ label: null, items }];
  const day = sameDay(items);
  const hasDates = day === null;
  const shown = rowsOnCard(
    groups.map((group) => group.items),
    { hasDates },
  );
  const hidden = items.length - shown.flat().length;
  return (
    <div>
      <BlockHeading text={heading} />
      {byPlace ? (
        <PlaceStrip
          places={places}
          letters={items}
          colorClasses={colorClasses}
        />
      ) : (
        <YearDots items={items} />
      )}
      {day && <SameDayLine day={day} />}
      {groups.map((group, index) => (
        <GroupOnCard
          key={index}
          group={{ ...group, items: shown[index]! }}
          hasDates={hasDates}
        />
      ))}
      {hidden > 0 && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() =>
            openGoshoList({ title: heading ?? LIST_TITLE, groups, partial })
          }
          className="flex min-h-11 w-full items-center justify-between gap-3 border-t border-border text-left text-sm text-accent"
        >
          還有 {hidden} 篇
          {partial && (
            <span className="text-xs text-muted-foreground">
              這裡沒有列出全部
            </span>
          )}
        </button>
      )}
      {partial && hidden === 0 && <PartialNote />}
    </div>
  );
}
