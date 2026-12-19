import type { OrientationCard } from "~/orientation/build";

type About = Extract<OrientationCard, { kind: "about" }>;

type Fact = {
  label: string;
  value: string;
  sub?: string;
  wide: boolean;
  today?: boolean;
};

function factsOf(card: About): Fact[] {
  const pair = card.written !== null && card.age !== null;
  const facts: (Fact | null)[] = [
    card.recipient
      ? { label: "寫給", value: card.recipient, wide: true }
      : null,
    card.written && {
      label: "執筆",
      value: card.written.western ?? card.written.era,
      sub: (card.written.western && card.written.era) || undefined,
      wide: !pair,
    },
    card.age ? { label: "聖壽", value: card.age, wide: !pair } : null,
    card.place ? { label: "地點", value: card.place, wide: true } : null,
    card.today
      ? {
          label: "今天",
          value: card.today.label,
          sub: card.today.pages,
          wide: true,
          today: true,
        }
      : null,
  ];
  return facts.filter((fact): fact is Fact => Boolean(fact));
}

export function AboutCard({ card }: { card: About }) {
  return (
    <dl className="mt-3 grid grid-cols-2 gap-2">
      {factsOf(card).map((fact) => (
        <div
          key={fact.label}
          className={`rounded-lg px-3 py-2.5 ${fact.wide ? "col-span-2" : ""} ${
            fact.today ? "border-2 border-accent" : "bg-muted/60"
          }`}
        >
          <dt className="text-xs text-muted-foreground">{fact.label}</dt>
          <dd
            className={`mt-0.5 font-serif text-lg font-bold leading-snug ${
              fact.today ? "text-accent" : ""
            }`}
          >
            {fact.value}
          </dd>
          {fact.sub && (
            <dd className="mt-0.5 text-xs text-muted-foreground">{fact.sub}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}
