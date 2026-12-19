import type { FigureBlockOf } from "~/gosho-db/content";

export function CompareBlock({
  block: { question, sides },
}: {
  block: FigureBlockOf<"compare">;
}) {
  return (
    <div>
      <p className="mb-1.5 font-serif text-[0.9375rem] font-bold leading-[1.375rem]">
        {question}
      </p>
      <dl
        className={`grid gap-1.5 ${sides.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}
      >
        {sides.map(({ who, text }, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-lg border border-border"
          >
            <dt className="bg-figure-fill px-2.5 py-1 text-[0.8125rem] leading-5 text-foreground/75">
              {who}
            </dt>
            <dd className="text-pretty px-2.5 py-2 text-sm leading-[1.55]">
              {text}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-1.5 text-xs leading-[1.125rem] text-muted-foreground">
        出處的說法不一樣，並列在這裡。
      </p>
    </div>
  );
}
