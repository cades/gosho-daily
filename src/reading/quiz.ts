import type { PrismaClient } from "~/gosho-db";

export type QuizQuestion = {
  id: string;
  goshoTitle: string;
  exam: string;
  year: number;
  passage: string | null;
  stem: string;
  /** The official paper the question came from, when known. */
  source: { title: string; url: string } | null;
} & (
  | { kind: "choice"; options: string[]; answerIndex: number }
  | { kind: "fill"; answers: string[] }
);

type QuestionRow = Awaited<ReturnType<typeof findCandidates>>[number];

function findCandidates(client: PrismaClient, readingId: string) {
  return client.examQuestionReading.findMany({
    where: { readingId, reading: { retiredAt: null } },
    orderBy: { questionId: "asc" },
    include: { question: true, reading: { include: { gosho: true } } },
  });
}

function toQuizQuestion(row: QuestionRow): QuizQuestion | null {
  const { question, reading } = row;
  const base = {
    id: question.id,
    goshoTitle: reading.gosho.title,
    exam: question.exam,
    year: question.year,
    passage: question.passage,
    stem: question.stem,
    source: question.sourceUrl
      ? { title: question.sourceTitle ?? question.sourceUrl, url: question.sourceUrl }
      : null,
  };
  if (question.kind === "choice" && question.answerIndex !== null) {
    return {
      ...base,
      kind: "choice",
      options: question.options,
      answerIndex: question.answerIndex,
    };
  }
  if (question.kind === "fill") {
    return { ...base, kind: "fill", answers: question.answers };
  }
  return null;
}

export async function pickQuestion(
  client: PrismaClient,
  readingId: string,
  random: () => number = Math.random,
): Promise<QuizQuestion | null> {
  const rows = await findCandidates(client, readingId);
  const candidates = rows
    .map(toQuizQuestion)
    .filter((question): question is QuizQuestion => question !== null);
  if (candidates.length === 0) return null;
  return candidates[Math.floor(random() * candidates.length)];
}

export async function pickQuestionOrNull(
  client: PrismaClient,
  readingId: string,
  log: (message: string, detail: unknown) => void = console.error,
): Promise<QuizQuestion | null> {
  try {
    return await pickQuestion(client, readingId);
  } catch (error) {
    log("pickQuestion failed", error);
    return null;
  }
}
