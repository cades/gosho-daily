import { stripSourceTags } from "~/content/sourceTags";

import type { Gosho, Paragraph, PrismaClient } from "~/gosho-db";

const CHARS_PER_MINUTE = 200;
const MINUTES_PER_CARD = 0.5;
const CARDS_ON_EVERY_READING = 2;

type ParagraphText = Pick<Paragraph, "classical" | "vernacular">;

type ReadingToEstimate = {
  seq: number;
  figureChars: number | null;
  gosho: Pick<
    Gosho,
    | "summary"
    | "background"
    | "figureChars"
    | "writtenPrecision"
    | "writtenAtPlace"
  >;
  paragraphs: ParagraphText[];
};

export type ReadingMinutes = { vernacular: number; both: number };

function charCount(texts: string[]): number {
  return texts.reduce((sum, text) => sum + [...text].length, 0);
}

function cardCount({
  writtenPrecision,
  writtenAtPlace,
}: ReadingToEstimate["gosho"]): number {
  const timeCard = writtenPrecision === "unknown" ? 0 : 1;
  const mapCard = writtenAtPlace === null ? 0 : 1;
  return CARDS_ON_EVERY_READING + timeCard + mapCard;
}

function expandedBackgroundChars({ seq, gosho }: ReadingToEstimate): number {
  if (seq !== 1) return 0;
  const { summary, background, figureChars } = gosho;
  const textChars = (text: string) => charCount([stripSourceTags(text)]);
  return textChars(summary) + (figureChars ?? textChars(background));
}

function ownCardChars({ figureChars }: ReadingToEstimate): number {
  return figureChars ?? 0;
}

export function readingMinutes(reading: ReadingToEstimate): ReadingMinutes {
  const vernacular =
    expandedBackgroundChars(reading) +
    ownCardChars(reading) +
    charCount(reading.paragraphs.map((p) => p.vernacular));
  const both =
    vernacular + charCount(reading.paragraphs.map((p) => p.classical));
  const cardMinutes = cardCount(reading.gosho) * MINUTES_PER_CARD;
  const minutes = (chars: number) =>
    Math.round(cardMinutes + chars / CHARS_PER_MINUTE);
  return { vernacular: minutes(vernacular), both: minutes(both) };
}

export function paragraphTexts(
  client: PrismaClient,
  paragraphIds: string[],
): Promise<ParagraphText[]> {
  return client.paragraph.findMany({
    where: { id: { in: paragraphIds } },
    select: { classical: true, vernacular: true },
  });
}

export async function loadReadingMinutes(
  client: PrismaClient,
  readingId: string,
): Promise<ReadingMinutes> {
  const { seq, figureChars, gosho, paragraphIds } =
    await client.reading.findUniqueOrThrow({
      where: { id: readingId },
      select: {
        seq: true,
        figureChars: true,
        paragraphIds: true,
        gosho: {
          select: {
            summary: true,
            background: true,
            figureChars: true,
            writtenPrecision: true,
            writtenAtPlace: true,
          },
        },
      },
    });
  const paragraphs = await paragraphTexts(client, paragraphIds);
  return readingMinutes({ seq, figureChars, gosho, paragraphs });
}
