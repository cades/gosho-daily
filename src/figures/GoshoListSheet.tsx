import { GoshoRow } from "./GoshoRow";
import type { GoshoItem } from "./GoshoRow";
import { SameDayLine } from "./SameDayLine";
import { PartialNote } from "./blocks/PartialNote";
import { PlaceName } from "./blocks/PlaceName";
import type { PlacePeriod } from "./blocks/PlaceName";
import { sameDay } from "./sameDay";

export type GoshoList = {
  title: string;
  groups: {
    label: string | null;
    stay?: PlacePeriod | null;
    items: GoshoItem[];
  }[];
  partial: boolean;
};

export function GoshoListSheet({ list }: { list: GoshoList }) {
  const day = sameDay(list.groups.flatMap(({ items }) => items));
  return (
    <>
      {day && <SameDayLine day={day} />}
      <div className="space-y-5">
        {list.groups.map(({ label, stay, items }, index) => (
          <section key={index}>
            {label && (
              <h3 className="font-serif text-[0.9375rem] font-bold">
                {stay ? <PlaceName label={label} stay={stay} /> : label}
              </h3>
            )}
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <GoshoRow
                  key={item.goshoId}
                  item={item}
                  hasDate={day === null}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
      {list.partial && <PartialNote />}
    </>
  );
}
