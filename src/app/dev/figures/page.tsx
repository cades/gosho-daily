import { getServerEnv } from "~/env";
import { notFound } from "next/navigation";
import { readFile } from "node:fs/promises";
import { DrawnPictures } from "~/figures/pictures/DrawnPictures";
import { picturesInBlocks } from "~/figures/pictures/picturesInBlocks";
import {
  blocksInCard,
  headwordsInCard,
  headwordsInEntity,
  uniqueEntityRefs,
} from "~/figures/refs";
import { SourceProvider } from "~/reading/components/SourceContext";
import { dictionaryViews } from "~/reading/load";

import { entityRefsInCard, parseContentFile } from "~/gosho-db/content";
import type { ContentFile } from "~/gosho-db/content";

import { FigurePreview } from "./FigurePreview";
import type { PreviewGosho } from "./FigurePreview";

const PHONE_WIDTH = 390;

function previewOf(content: ContentFile, ids: string[]) {
  const shown = content.gosho.flatMap(({ id, title, background, figures }) =>
    figures && (ids.length === 0 || ids.includes(id))
      ? [{ id, title, background, figures } satisfies PreviewGosho]
      : [],
  );
  const cards = shown.flatMap(({ figures }) => figures);
  const refs = new Set(
    uniqueEntityRefs(cards.flatMap(entityRefsInCard)).map(
      ({ kind, name }) => `${kind}:${name}`,
    ),
  );
  const entities = content.entityPages
    .filter(({ kind, name }) => refs.has(`${kind}:${name}`))
    .map(({ kind, name, line, facts, headword }) => ({
      kind,
      name,
      line,
      facts,
      headword,
    }));
  const headwords = new Set([
    ...cards.flatMap(headwordsInCard),
    ...entities.flatMap(headwordsInEntity),
  ]);
  return {
    shown,
    entities,
    dictionary: dictionaryViews(
      content.dictionary.filter(({ headword }) => headwords.has(headword)),
      new Set(content.gosho.flatMap((g) => [g.title, ...g.aliases])),
    ),
    goshoIndex: content.gosho.flatMap((g) =>
      g.readings[0]
        ? [
            {
              id: g.id,
              volume: g.volume,
              firstPage: g.firstPage,
              lastPage: g.lastPage,
              firstReadingId: g.readings[0].id,
            },
          ]
        : [],
    ),
  };
}

export default async function FigurePreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ file?: string; ids?: string; width?: string }>;
}) {
  if (!getServerEnv().dev.login) notFound();
  const { file, ids, width } = await searchParams;
  if (!file) return <p className="p-4">網址要加 ?file=內容檔的完整路徑</p>;

  const content = parseContentFile(JSON.parse(await readFile(/* turbopackIgnore: true */ file, "utf8")));
  const { shown, entities, dictionary, goshoIndex } = previewOf(
    content,
    ids?.split(",").filter(Boolean) ?? [],
  );
  return (
    <SourceProvider dictionary={dictionary} goshoIndex={goshoIndex}>
      <DrawnPictures
        pictures={picturesInBlocks(
          shown.flatMap(({ figures }) => figures.flatMap(blocksInCard)),
        )}
      >
        <FigurePreview
          gosho={shown}
          entities={entities}
          width={Number(width) || PHONE_WIDTH}
        />
      </DrawnPictures>
    </SourceProvider>
  );
}
