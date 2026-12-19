import { entityHref } from "~/content/labels";
import { Markdown } from "~/reading/components/Markdown";
import { SourceTag } from "~/reading/components/SourceTag";

import type { FigureCard } from "~/gosho-db/content";

import { ForwardLink } from "./ForwardLink";
import type { BackgroundSection } from "./sections";

export type CardSections = { card: FigureCard; sections: BackgroundSection[] };

export function SectionsSheet({
  content: { card, sections },
}: {
  content: CardSections;
}) {
  const eventPage = card.event?.page;
  return (
    <div className="space-y-7">
      {eventPage && (
        <ForwardLink href={entityHref(eventPage)}>
          看〈{eventPage.name}〉的完整頁面
        </ForwardLink>
      )}
      {sections.map(({ heading, text }) => (
        <section key={heading ?? ""}>
          {heading && heading !== card.title && (
            <h3 className="mb-2 font-semibold">{heading}</h3>
          )}
          <Markdown text={text} />
        </section>
      ))}
      {card.extraItems.length > 0 && (
        <section className="border-t border-border pt-5">
          <h3 className="font-semibold">這張卡上的其他內容</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.9375rem] leading-[1.8]">
            {card.extraItems.map(({ text, sources }, index) => (
              <li key={index}>
                {text}
                {sources.map((raw) => (
                  <SourceTag key={raw} raw={raw} />
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
