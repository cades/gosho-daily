import { entityHref } from "~/content/labels";
import { Markdown } from "~/reading/components/Markdown";
import type { EntityBrief } from "~/reading/load";

import { ForwardLink } from "./ForwardLink";
import { firstSentences } from "./firstSentences";

const FACTS_IN_SHEET = 2;

const PAGE_NAMES: Record<EntityBrief["kind"], string> = {
  person: "人物頁",
  place: "地點頁",
  event: "事件頁",
};

export function EntitySheet({ entity }: { entity: EntityBrief }) {
  return (
    <>
      {entity.line && (
        <p className="mb-3 text-sm text-muted-foreground">{entity.line}</p>
      )}
      <Markdown text={firstSentences(entity.facts, FACTS_IN_SHEET)} />
      <ForwardLink href={entityHref(entity)} className="mt-4">
        看完整的{PAGE_NAMES[entity.kind]}
      </ForwardLink>
    </>
  );
}
