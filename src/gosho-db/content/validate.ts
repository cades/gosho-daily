import { entityRefsInBlocks, entityRefsInCard } from "./figures";
import type {
  ContentEntityPage,
  EntityRef,
  FigureBlock,
  FigureBlockOf,
  FigureCard,
} from "./figures";
import type { ContentFile, ContentGosho, ContentParagraph } from "./format";

export type ValidationCode =
  | "EMPTY_CONTENT"
  | "UNAPPROVED_GOSHO"
  | "INFERENCE_TAG"
  | "DUPLICATE_ID"
  | "UNKNOWN_PARAGRAPH"
  | "PARAGRAPH_OTHER_GOSHO"
  | "READING_COVERAGE"
  | "OFFSET_OUT_OF_RANGE"
  | "UNKNOWN_READING_IN_ROUTE"
  | "UNKNOWN_PLACE"
  | "UNKNOWN_READING_IN_QUESTION"
  | "BAD_QUESTION"
  | "FIGURE_SECTIONS"
  | "FIGURE_READING"
  | "UNKNOWN_ENTITY_PAGE"
  | "TIMELINE_ZOOM"
  | "GOSHO_LIST_PLACES";

export type ValidationIssue = {
  code: ValidationCode;
  message: string;
  goshoId?: string;
};

export type ValidateOptions = {
  allowUnapproved: boolean;
  includeReview?: boolean;
};

const INFERENCE_TAG = "〔推論〕";
const BLANK = /【[^】]*】/g;
const SECTION_HEADING = /^### (.+)$/gm;

type Report = (code: ValidationCode, message: string, goshoId?: string) => void;

function publishableStatuses(
  options: ValidateOptions,
): ReadonlySet<ContentGosho["status"]> {
  return new Set(options.includeReview ? ["approved", "review"] : ["approved"]);
}

function findDuplicates(ids: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return [...duplicates];
}

function inferenceTextOf(gosho: ContentGosho): string[] {
  return [
    gosho.summary,
    gosho.background,
    ...gosho.outline.map((item) => item.summary),
    JSON.stringify(gosho.figures),
  ];
}

export function validateContent(
  content: ContentFile,
  options: ValidateOptions,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const report: Report = (code, message, goshoId) => {
    issues.push(
      goshoId === undefined ? { code, message } : { code, message, goshoId },
    );
  };

  if (content.gosho.length === 0) {
    report("EMPTY_CONTENT", "The content file contains no gosho.");
    return issues;
  }

  const paragraphById = new Map<string, ContentParagraph>();
  for (const paragraph of content.paragraphs) {
    if (!paragraphById.has(paragraph.id))
      paragraphById.set(paragraph.id, paragraph);
  }

  for (const id of findDuplicates(content.gosho.map((g) => g.id))) {
    report("DUPLICATE_ID", `Gosho id ${id} is used more than once.`, id);
  }
  for (const id of findDuplicates(content.paragraphs.map((p) => p.id))) {
    report("DUPLICATE_ID", `Paragraph id ${id} is used more than once.`);
  }
  const allReadings = content.gosho.flatMap((g) => g.readings);
  for (const id of findDuplicates(allReadings.map((r) => r.id))) {
    report("DUPLICATE_ID", `Reading id ${id} is used more than once.`);
  }
  for (const id of findDuplicates(content.routes.map((r) => r.id))) {
    report("DUPLICATE_ID", `Route id ${id} is used more than once.`);
  }

  const publishable = publishableStatuses(options);
  for (const gosho of content.gosho) {
    if (!options.allowUnapproved) {
      if (!publishable.has(gosho.status)) {
        report(
          "UNAPPROVED_GOSHO",
          `Gosho ${gosho.id} has status ${gosho.status}, which this import does not publish.`,
          gosho.id,
        );
      }
      if (inferenceTextOf(gosho).some((text) => text.includes(INFERENCE_TAG))) {
        report(
          "INFERENCE_TAG",
          `Gosho ${gosho.id} still contains the ${INFERENCE_TAG} tag.`,
          gosho.id,
        );
      }
    }

    const checkReference = (paragraphId: string, where: string): boolean => {
      const paragraph = paragraphById.get(paragraphId);
      if (!paragraph) {
        report(
          "UNKNOWN_PARAGRAPH",
          `Gosho ${gosho.id} ${where} refers to unknown paragraph ${paragraphId}.`,
          gosho.id,
        );
        return false;
      }
      if (paragraph.goshoId !== gosho.id) {
        report(
          "PARAGRAPH_OTHER_GOSHO",
          `Gosho ${gosho.id} ${where} refers to paragraph ${paragraphId}, which belongs to gosho ${paragraph.goshoId}.`,
          gosho.id,
        );
        return false;
      }
      return true;
    };

    const checkRange = (
      paragraphId: string,
      version: "classical" | "vernacular",
      start: number,
      end: number,
      where: string,
    ): void => {
      if (!checkReference(paragraphId, where)) return;
      const length = paragraphById.get(paragraphId)![version].length;
      if (!(start >= 0 && start < end && end <= length)) {
        report(
          "OFFSET_OUT_OF_RANGE",
          `Gosho ${gosho.id} ${where} has range ${start}-${end} outside the ${version} text of paragraph ${paragraphId} (length ${length}).`,
          gosho.id,
        );
      }
    };

    gosho.outline.forEach((item, index) => {
      checkReference(
        item.firstParagraphId,
        `outline item ${index + 1} first paragraph`,
      );
      checkReference(
        item.lastParagraphId,
        `outline item ${index + 1} last paragraph`,
      );
    });
    for (const term of gosho.terms) {
      for (const occurrence of term.occurrences) {
        checkRange(
          occurrence.paragraphId,
          occurrence.version,
          occurrence.start,
          occurrence.end,
          `term ${term.headword}`,
        );
      }
    }
    for (const quote of gosho.sutraQuotes) {
      checkRange(
        quote.paragraphId,
        quote.version,
        quote.start,
        quote.end,
        `sutra quote (${quote.sutra} ${quote.chapter})`,
      );
    }

    let readingsReferenceValid = true;
    for (const reading of gosho.readings) {
      const firstOk = checkReference(
        reading.firstParagraphId,
        `reading ${reading.id} first paragraph`,
      );
      const lastOk = checkReference(
        reading.lastParagraphId,
        `reading ${reading.id} last paragraph`,
      );
      readingsReferenceValid &&= firstOk && lastOk;
    }
    if (readingsReferenceValid)
      checkCoverage(gosho, content.paragraphs, report);
    if (gosho.figures) {
      checkFigureSections(gosho, gosho.figures, report);
      checkFigureReadings(gosho, gosho.figures, report);
    }
  }

  const readingIds = new Set(allReadings.map((r) => r.id));
  for (const id of findDuplicates(content.questions.map((q) => q.id))) {
    report("DUPLICATE_ID", `Question id ${id} is used more than once.`);
  }
  checkQuestions(content, readingIds, report);

  for (const route of content.routes) {
    for (const readingId of route.readingIds) {
      if (!readingIds.has(readingId)) {
        report(
          "UNKNOWN_READING_IN_ROUTE",
          `Route ${route.id} lists unknown reading ${readingId}.`,
        );
      }
    }
  }

  checkPlaceReferences(content, report);
  checkEntityPages(content, options, report);
  checkFigureBlocks(content, report);

  return issues;
}

function checkFigureSections(
  gosho: ContentGosho,
  figures: FigureCard[],
  report: Report,
): void {
  const headings = [...gosho.background.matchAll(SECTION_HEADING)].map(
    (match) => match[1]!.trim(),
  );
  const fail = (message: string): void =>
    report("FIGURE_SECTIONS", `Gosho ${gosho.id}: ${message}`, gosho.id);

  for (const card of figures) {
    for (const section of card.sections) {
      const count = headings.filter((heading) => heading === section).length;
      if (count !== 1) {
        fail(
          `card ${card.tab} covers section ${section}, which appears ${count} times in the background.`,
        );
      }
    }
  }
  const covered = new Set(figures.flatMap((card) => card.sections));
  for (const heading of headings) {
    if (!covered.has(heading))
      fail(`no card covers background section ${heading}.`);
  }
}

function checkFigureReadings(
  gosho: ContentGosho,
  figures: FigureCard[],
  report: Report,
): void {
  const readingIds = new Set(gosho.readings.map(({ id }) => id));
  for (const card of figures) {
    if (card.reading !== null && !readingIds.has(card.reading))
      report(
        "FIGURE_READING",
        `Gosho ${gosho.id}: card ${card.tab} belongs to reading ${card.reading}, which is not one of its readings.`,
        gosho.id,
      );
  }
}

function entityKey({ kind, name }: EntityRef): string {
  return `${kind} ${name}`;
}

function entityPageText(page: ContentEntityPage): string {
  return JSON.stringify([page.line, page.facts, page.blocks]);
}

function checkEntityPages(
  content: ContentFile,
  options: ValidateOptions,
  report: Report,
): void {
  const keys = content.entityPages.map(entityKey);
  for (const key of findDuplicates(keys)) {
    report("DUPLICATE_ID", `Entity page ${key} is used more than once.`);
  }

  const known = new Set(keys);
  const checkRefs = (refs: EntityRef[], where: string, goshoId?: string) => {
    for (const ref of refs) {
      if (!known.has(entityKey(ref))) {
        report(
          "UNKNOWN_ENTITY_PAGE",
          `${where} points at ${entityKey(ref)}, which is not in entityPages.`,
          goshoId,
        );
      }
    }
  };

  for (const gosho of content.gosho) {
    for (const card of gosho.figures ?? []) {
      checkRefs(
        entityRefsInCard(card),
        `Gosho ${gosho.id} card ${card.tab}`,
        gosho.id,
      );
    }
  }
  for (const page of content.entityPages) {
    checkRefs(
      [...page.related, ...entityRefsInBlocks(page.blocks)],
      `Entity page ${entityKey(page)}`,
    );
    if (
      !options.allowUnapproved &&
      entityPageText(page).includes(INFERENCE_TAG)
    ) {
      report(
        "INFERENCE_TAG",
        `Entity page ${entityKey(page)} still contains the ${INFERENCE_TAG} tag.`,
      );
    }
  }
}

function checkFigureBlocks(content: ContentFile, report: Report): void {
  for (const gosho of content.gosho) {
    for (const card of gosho.figures ?? []) {
      checkBlocks(
        [...card.eventBlocks, ...card.blocks],
        `Gosho ${gosho.id} card ${card.tab}`,
        report,
        gosho.id,
      );
    }
  }
  for (const page of content.entityPages) {
    checkBlocks(page.blocks, `Entity page ${entityKey(page)}`, report);
  }
}

function checkBlocks(
  blocks: FigureBlock[],
  where: string,
  report: Report,
  goshoId?: string,
): void {
  for (const block of blocks) {
    if (block.type === "timeline") {
      const problem = timelineZoomProblem(block);
      if (problem) report("TIMELINE_ZOOM", `${where}: ${problem}`, goshoId);
    }
    if (block.type === "gosho_list") {
      const problem = goshoPlacesProblem(block);
      if (problem) report("GOSHO_LIST_PLACES", `${where}: ${problem}`, goshoId);
    }
  }
}

function timelineZoomProblem({
  items,
  zoom,
}: FigureBlockOf<"timeline">): string | null {
  if (!zoom) return null;
  if (items.length !== 2 || items[1]!.gap === null)
    return "a zoom needs a timeline of two items with a gap between them.";
  const points = zoom.items;
  const [start, end] = [points[0]!, points.at(-1)!];
  if (
    start.elapsed !== null ||
    points.slice(1).some(({ elapsed }) => elapsed === null)
  )
    return "every zoom item except the first must say how long has passed.";
  if (
    start.at !== 0 ||
    end.at !== 1 ||
    points.some(({ at }, i) => i > 0 && at <= points[i - 1]!.at)
  )
    return "zoom items must run from 0 to 1 in order.";
  if (
    [start, end].some(
      ({ text, date, label }) =>
        text === null || (date === null && label === null),
    )
  )
    return "the first and last zoom items need a text and a date or label.";
  return null;
}

function endsBeforeItStarts(from: string, to: string): boolean {
  return to < from.slice(0, to.length);
}

function goshoPlacesProblem({
  items,
  byPlace,
}: FigureBlockOf<"gosho_list">): string | null {
  if (!byPlace) return null;
  const { groups } = byPlace;
  if (groups.length < 2) return "a list by place needs at least two places.";
  if (groups.every(({ from }) => from === null))
    return "a list by place needs the period of at least one place.";
  for (const { label, from, to } of groups) {
    if ((from === null) !== (to === null))
      return `the period of ${label} needs both a start and an end.`;
    if (from !== null && to !== null && endsBeforeItStarts(from, to))
      return `the period of ${label} ends before it starts.`;
  }
  const listed = items.map(({ goshoId }) => goshoId).sort();
  const grouped = groups.flatMap(({ goshoIds }) => goshoIds).sort();
  if (listed.join() !== grouped.join())
    return "every gosho of the list must be in exactly one place.";
  return null;
}

function checkQuestions(
  content: ContentFile,
  readingIds: ReadonlySet<string>,
  report: Report,
): void {
  for (const question of content.questions) {
    for (const readingId of question.readingIds) {
      if (!readingIds.has(readingId)) {
        report(
          "UNKNOWN_READING_IN_QUESTION",
          `Question ${question.id} lists unknown reading ${readingId}.`,
        );
      }
    }
    if (question.kind === "choice") {
      if (question.answerIndex >= question.options.length) {
        report(
          "BAD_QUESTION",
          `Question ${question.id} has answer index ${question.answerIndex} but only ${question.options.length} options.`,
        );
      }
    } else {
      const blanks = question.stem.match(BLANK)?.length ?? 0;
      if (blanks !== question.answers.length) {
        report(
          "BAD_QUESTION",
          `Question ${question.id} has ${blanks} blanks but ${question.answers.length} answers.`,
        );
      }
    }
  }
}

function checkPlaceReferences(content: ContentFile, report: Report): void {
  const placeNames = new Set(content.places.map((p) => p.name));
  for (const gosho of content.gosho) {
    if (gosho.writtenAt && !placeNames.has(gosho.writtenAt.place)) {
      report(
        "UNKNOWN_PLACE",
        `Gosho ${gosho.id} was written at ${gosho.writtenAt.place}, which is not in places.`,
        gosho.id,
      );
    }
  }
  for (const event of content.events) {
    if (event.place !== null && !placeNames.has(event.place)) {
      report(
        "UNKNOWN_PLACE",
        `Event ${event.name} happened at ${event.place}, which is not in places.`,
      );
    }
  }
  for (const person of content.people) {
    for (const home of person.homes) {
      if (!placeNames.has(home.place)) {
        report(
          "UNKNOWN_PLACE",
          `${person.name} lived at ${home.place}, which is not in places.`,
        );
      }
    }
  }
}

function checkCoverage(
  gosho: ContentGosho,
  paragraphs: ContentParagraph[],
  report: Report,
): void {
  const own = paragraphs.filter((p) => p.goshoId === gosho.id);
  const orderById = new Map(own.map((p) => [p.id, p.order]));
  const lastOrder = Math.max(0, ...own.map((p) => p.order));
  const fail = (message: string): void =>
    report("READING_COVERAGE", `Gosho ${gosho.id}: ${message}`, gosho.id);

  if (gosho.readings.length === 0) {
    fail("has no readings.");
    return;
  }

  const readings = [...gosho.readings].sort((a, b) => a.seq - b.seq);
  let expectedStart = 1;
  for (const reading of readings) {
    const start = orderById.get(reading.firstParagraphId)!;
    const end = orderById.get(reading.lastParagraphId)!;
    if (end < start) {
      fail(`reading ${reading.id} ends before it starts.`);
      return;
    }
    if (start !== expectedStart) {
      fail(
        `reading ${reading.id} starts at paragraph order ${start} but order ${expectedStart} was expected (gap or overlap).`,
      );
      return;
    }
    expectedStart = end + 1;
  }
  if (expectedStart - 1 !== lastOrder) {
    fail(
      `readings end at paragraph order ${expectedStart - 1} but the last paragraph has order ${lastOrder}.`,
    );
  }
}
