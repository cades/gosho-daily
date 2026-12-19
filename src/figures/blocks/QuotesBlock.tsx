import type { FigureBlockOf } from "~/gosho-db/content";

import { BlockHeading } from "./BlockHeading";

type Quote = FigureBlockOf<"quotes">["quotes"][number];

const bubbleClass =
  "max-w-[92%] rounded-[14px] px-3 py-2 text-[0.9375rem] leading-[1.55]";

const OWN_ANSWER = /^(信裡|篇中|教他)|大聖人|^日蓮|^聖人|^主人|^陳狀/;

function Speech({ caption, quote, reply }: Quote) {
  return (
    <div className="flex flex-col gap-1">
      <div
        className={`${bubbleClass} self-start rounded-bl-[3px] bg-figure-fill text-foreground`}
      >
        <p className="text-xs leading-[1.5] text-foreground/75">{caption}</p>
        <blockquote className="text-pretty">「{quote}」</blockquote>
      </div>
      {reply && (
        <div
          className={`${bubbleClass} self-end rounded-br-[3px] ${
            OWN_ANSWER.test(reply.caption)
              ? "bg-accent text-accent-foreground"
              : "border border-border bg-card"
          }`}
        >
          <p className="text-xs leading-[1.5]">{reply.caption}</p>
          <blockquote className="text-pretty">「{reply.text}」</blockquote>
        </div>
      )}
    </div>
  );
}

function LetterQuote({ caption, quote }: Quote) {
  return (
    <div className="border-l-[3px] border-accent/70 py-0.5 pl-3">
      <p className="text-xs leading-[1.5] text-muted-foreground">{caption}</p>
      <blockquote className="text-pretty font-serif text-[0.9375rem] font-medium leading-[1.55]">
        「{quote}」
      </blockquote>
    </div>
  );
}

export function QuotesBlock({
  block: { heading, quotes },
}: {
  block: FigureBlockOf<"quotes">;
}) {
  return (
    <div>
      <BlockHeading text={heading} />
      <div className="flex flex-col gap-2.5">
        {quotes.map((quote, index) =>
          quote.voice === "speech" ? (
            <Speech key={index} {...quote} />
          ) : (
            <LetterQuote key={index} {...quote} />
          ),
        )}
      </div>
    </div>
  );
}
