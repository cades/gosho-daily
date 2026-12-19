import type { FigureCard } from "~/gosho-db/content";

export type BackgroundSection = { heading: string | null; text: string };

const HEADING = /^### (.+)$/;

export function splitSections(background: string): BackgroundSection[] {
  const sections: { heading: string | null; lines: string[] }[] = [
    { heading: null, lines: [] },
  ];
  for (const line of background.split("\n")) {
    const heading = HEADING.exec(line)?.[1]?.trim();
    if (heading) sections.push({ heading, lines: [] });
    else sections.at(-1)!.lines.push(line);
  }
  return sections
    .map(({ heading, lines }) => ({ heading, text: lines.join("\n").trim() }))
    .filter(({ heading, text }) => heading !== null || text !== "");
}

export function sectionsOfCard(
  sections: BackgroundSection[],
  card: Pick<FigureCard, "sections">,
  isFirstCard: boolean,
): BackgroundSection[] {
  return sections.filter(({ heading }) =>
    heading === null ? isFirstCard : card.sections.includes(heading),
  );
}
