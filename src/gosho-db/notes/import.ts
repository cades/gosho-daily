import type { PrismaClient } from "../index";
import { inSequence } from "../index";
import { NotesFormatError, type NotesFile } from "./format";

export interface NotesImportSummary {
  gosho: number;
  questions: number;
}

/**
 * Checks a notes file against the database (every gosho, paragraph and
 * reading it names must be there), then writes it. Each gosho's notes and
 * each question replace what was there before, so importing the same file
 * again gives the same result. Nothing else changes.
 */
export async function importNotes(client: PrismaClient, notes: NotesFile): Promise<NotesImportSummary> {
  const goshoIds = notes.gosho.map((entry) => entry.id);
  const [gosho, paragraphs, readings] = await Promise.all([
    client.gosho.findMany({ where: { id: { in: goshoIds } }, select: { id: true } }),
    client.paragraph.findMany({ where: { goshoId: { in: goshoIds } }, select: { id: true, goshoId: true } }),
    client.reading.findMany({ select: { id: true, goshoId: true } }),
  ]);
  const knownGosho = new Set(gosho.map((row) => row.id));
  const paragraphGosho = new Map(paragraphs.map((row) => [row.id, row.goshoId]));
  const readingGosho = new Map(readings.map((row) => [row.id, row.goshoId]));

  const issues: string[] = [];
  for (const entry of notes.gosho) {
    if (!knownGosho.has(entry.id)) {
      issues.push(`gosho ${entry.id}: not in this database`);
      continue;
    }
    for (const item of entry.outline ?? []) {
      for (const id of [item.firstParagraphId, item.lastParagraphId])
        if (paragraphGosho.get(id) !== entry.id)
          issues.push(`gosho ${entry.id}: outline names paragraph ${id}, which is not this gosho's`);
    }
    for (const card of entry.figures ?? []) {
      if (card.reading && readingGosho.get(card.reading) !== entry.id)
        issues.push(`gosho ${entry.id}: card "${card.title}" names reading ${card.reading}, which is not this gosho's`);
    }
  }
  for (const question of notes.questions) {
    for (const id of question.readingIds)
      if (!readingGosho.has(id)) issues.push(`questions ${question.id}: no reading ${id}`);
  }
  if (issues.length) throw new NotesFormatError(issues);

  await inSequence(client, async (step) => {
    for (const entry of notes.gosho) {
      await step.gosho.update({
        where: { id: entry.id },
        data: {
          ...(entry.summary !== undefined && { summary: entry.summary }),
          ...(entry.background !== undefined && { background: entry.background }),
          ...(entry.outline !== undefined && { outline: entry.outline }),
          ...(entry.figures !== undefined && { figures: entry.figures }),
          notesBy: "ai",
          notesSources: entry.sources,
        },
      });
    }
    for (const question of notes.questions) {
      const fields = {
        examId: question.examId,
        exam: question.exam,
        year: question.year,
        kind: question.kind,
        passage: question.passage,
        stem: question.stem,
        options: question.kind === "choice" ? question.options : [],
        answerIndex: question.kind === "choice" ? question.answerIndex : null,
        answers: question.kind === "fill" ? question.answers : [],
        sourceTitle: question.source.title,
        sourceUrl: question.source.url,
      };
      await step.examQuestion.upsert({
        where: { id: question.id },
        create: { id: question.id, ...fields },
        update: fields,
      });
      await step.examQuestionReading.deleteMany({ where: { questionId: question.id } });
      for (const readingId of question.readingIds)
        await step.examQuestionReading.create({ data: { questionId: question.id, readingId } });
    }
  });
  return { gosho: notes.gosho.length, questions: notes.questions.length };
}
