import type { FigureBlockOf } from "~/gosho-db/content";

import { useExplanation } from "../FigureSheets";
import { sealCharacters } from "../sealCharacters";
import { BlockHeading } from "./BlockHeading";
import { PartialNote } from "./PartialNote";
import { PhraseText } from "./PhraseText";
import { Seal } from "./Seal";

type People = FigureBlockOf<"people">;
type Group = People["groups"][number];
type Person = Group["people"][number];

const rowClass =
  "flex w-full items-center gap-2.5 rounded-[10px] bg-figure-fill px-3 py-1.5 text-left leading-[1.45]";

function PersonRow({
  person,
  character,
  note,
}: {
  person: Person;
  character: string;
  note: string | null;
}) {
  const open = useExplanation()(person);
  const content = (
    <>
      <Seal character={character} size="large" />
      <span className="min-w-0 flex-1">
        <span className="block font-serif text-base font-bold">
          {person.name}
        </span>
        {person.line && (
          <span className="block text-[0.8125rem] text-foreground/75">
            {person.line}
          </span>
        )}
        {note && (
          <span className="block text-[0.8125rem] text-foreground">{note}</span>
        )}
      </span>
      {open && (
        <span aria-hidden="true" className="text-lg leading-none text-accent">
          ›
        </span>
      )}
    </>
  );
  if (!open) return <div className={rowClass}>{content}</div>;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={open}
      className={`${rowClass} hover:brightness-[0.97]`}
    >
      {content}
    </button>
  );
}

const chipClass =
  "flex w-full flex-col items-center gap-1 text-center text-xs leading-[1.35]";

function PersonChip({
  person,
  character,
  charactersPerLine,
  andOthers,
}: {
  person: Person;
  character: string;
  charactersPerLine: number;
  andOthers: boolean;
}) {
  const open = useExplanation()(person);
  const name = (
    <span className="block">
      <PhraseText text={person.name} charactersPerLine={charactersPerLine} />
      {andOthers && <span className="text-muted-foreground">等</span>}
    </span>
  );
  const seal = <Seal character={character} size="small" />;
  if (!open)
    return (
      <div className={chipClass}>
        {seal}
        {name}
      </div>
    );
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={open}
      className={`${chipClass} hover:text-accent`}
    >
      {seal}
      {name}
    </button>
  );
}

const CHIP_LAYOUTS = {
  three: { columns: "grid-cols-3", charactersPerLine: 7 },
  four: { columns: "grid-cols-4", charactersPerLine: 5 },
  five: { columns: "grid-cols-5", charactersPerLine: 4 },
} as const;

function chipLayout(people: Person[]) {
  if (people.length <= 3 || people.length === 6) return CHIP_LAYOUTS.three;
  return people.length === 5 ? CHIP_LAYOUTS.five : CHIP_LAYOUTS.four;
}

function PeopleGroup({ group }: { group: Group }) {
  const { people, look, partial, note } = group;
  const last = people.length - 1;
  const characters = sealCharacters(people.map(({ name }) => name));
  const { columns, charactersPerLine } = chipLayout(people);
  return (
    <>
      <p className="text-sm leading-[1.375rem] text-muted-foreground">
        {group.label}
      </p>
      {look === "rows" ? (
        <ul className="mt-1.5 space-y-1.5">
          {people.map((person, index) => (
            <li key={person.name}>
              <PersonRow
                person={person}
                character={characters[index]!}
                note={index === last ? note : null}
              />
            </li>
          ))}
        </ul>
      ) : (
        <ul className={`mt-1.5 grid gap-x-1 gap-y-1.5 ${columns}`}>
          {people.map((person, index) => (
            <li key={person.name}>
              <PersonChip
                person={person}
                character={characters[index]!}
                charactersPerLine={charactersPerLine}
                andOthers={partial && index === last}
              />
            </li>
          ))}
        </ul>
      )}
      {look === "chips" && note && (
        <p className="mt-1.5 text-pretty text-[0.8125rem] leading-[1.45]">
          {note}
        </p>
      )}
      {look === "rows" && partial && <PartialNote />}
    </>
  );
}

const BRANCH_CLASS =
  "relative pb-2 pl-[18px] last:pb-0 " +
  "before:absolute before:-top-3 before:bottom-0 before:left-0 before:w-0.5 before:bg-figure-line " +
  "last:before:bottom-auto last:before:h-6 " +
  "after:absolute after:left-0 after:top-2.5 after:h-0.5 after:w-[13px] after:bg-figure-line";

function LineToCenter() {
  return (
    <span
      aria-hidden="true"
      className="absolute left-0 right-[calc(50%+0.25rem)] top-0 z-[1] h-2 border-b-2 border-r-2 border-figure-line before:absolute before:left-0 before:top-0 before:h-1.5 before:w-0.5 before:bg-card"
    />
  );
}

function LinkedToLetter({ groups }: { groups: Group[] }) {
  return (
    <div className="relative -mt-3.5 ml-2 pt-3">
      <LineToCenter />
      {groups.map((group) => (
        <div
          key={group.label}
          data-linked-to-letter=""
          className={BRANCH_CLASS}
        >
          <PeopleGroup group={group} />
        </div>
      ))}
    </div>
  );
}

function recipientsAtTheStart(groups: Group[]): Group[] {
  const other = groups.findIndex(({ receives }) => !receives);
  return other === -1 ? groups : groups.slice(0, other);
}

export function PeopleBlock({
  block: { heading, groups },
  isBelowLetter,
}: {
  block: People;
  isBelowLetter: boolean;
}) {
  const linked = isBelowLetter && !heading ? recipientsAtTheStart(groups) : [];
  return (
    <div>
      <BlockHeading text={heading} />
      <div className="space-y-3">
        {linked.length > 0 && <LinkedToLetter groups={linked} />}
        {groups.slice(linked.length).map((group) => (
          <div key={group.label}>
            <PeopleGroup group={group} />
          </div>
        ))}
      </div>
    </div>
  );
}
