import { z } from "zod";

import { figureCardSchema } from "../content/figures";
import { examQuestionBase, outlineItemSchema } from "../content/format";

/**
 * A notes file: what the owner made with their own AI agent from the text
 * the app fetched, to import into their own database. Summaries, background,
 * a paragraph map and background cards per gosho, and exam questions taken
 * from the official papers. Every entry names where it came from.
 */

export const NOTES_KIND = "gosho-daily-notes";

/** Sites a source may point at: the official ones the app reads from. */
export const OFFICIAL_HOSTS = ["cht.sgilibrary.org", "www.twsgi.org.tw", "www.sokaglobal.org"];

const officialUrl = z
  .url({ protocol: /^https$/ })
  .refine((url) => OFFICIAL_HOSTS.includes(new URL(url).hostname), {
    message: `must be an https address on ${OFFICIAL_HOSTS.join(", ")}`,
  });

export const sourceSchema = z.strictObject({
  title: z.string().min(1).describe("What the page is, e.g. the gosho's title and page"),
  url: officialUrl.describe("The official page or file the entry was made from"),
});

const goshoNotesSchema = z
  .strictObject({
    id: z.string().min(1).describe("The gosho's id in your database"),
    summary: z.string().min(1).optional().describe("Markdown, a few short paragraphs"),
    background: z.string().min(1).optional().describe("Markdown: when, where, to whom, why"),
    outline: z.array(outlineItemSchema).min(1).optional(),
    figures: z.array(figureCardSchema).min(1).optional(),
    sources: z
      .array(sourceSchema)
      .min(1)
      .refine((sources) => sources.some((s) => new URL(s.url).hostname === "cht.sgilibrary.org"), {
        message: "needs at least one link to the gosho's page on cht.sgilibrary.org",
      }),
  })
  .refine((notes) => notes.summary || notes.background || notes.outline || notes.figures, {
    message: "has nothing to import: give summary, background, outline or figures",
  });

const questionSource = z.strictObject({
  title: z.string().min(1).describe("The paper, e.g. its exam name and year"),
  url: officialUrl.describe("The official PDF the question came from"),
});

export const notesQuestionSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    ...examQuestionBase,
    kind: z.literal("choice"),
    options: z.array(z.string().min(1)).min(2),
    answerIndex: z.number().int().min(0),
    source: questionSource,
  }),
  z.strictObject({
    ...examQuestionBase,
    kind: z.literal("fill"),
    answers: z.array(z.string().min(1)).min(1),
    source: questionSource,
  }),
]);

export const notesFileSchema = z.strictObject({
  kind: z.literal(NOTES_KIND),
  schemaVersion: z.literal(1),
  generatedAt: z.iso.datetime({ offset: true }),
  gosho: z.array(goshoNotesSchema).default([]),
  questions: z.array(notesQuestionSchema).default([]),
});

export type NotesFile = z.infer<typeof notesFileSchema>;
export type NotesSource = z.infer<typeof sourceSchema>;
export type GoshoNotes = NotesFile["gosho"][number];
export type NotesQuestion = NotesFile["questions"][number];

export class NotesFormatError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Invalid notes file:\n${issues.join("\n")}`);
    this.name = "NotesFormatError";
    this.issues = issues;
  }
}

export function parseNotesFile(json: unknown): NotesFile {
  const result = notesFileSchema.safeParse(json);
  if (!result.success) {
    throw new NotesFormatError(
      result.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`),
    );
  }
  const issues: string[] = [];
  for (const entry of result.data.gosho) {
    const texts = [entry.summary, entry.background, ...(entry.outline ?? []).map((i) => i.summary)];
    if (texts.some((text) => text?.includes("〔推論〕")))
      issues.push(`gosho ${entry.id}: 〔推論〕 marks a guess; leave out what the text does not say`);
  }
  for (const question of result.data.questions) {
    if (question.kind === "choice" && question.answerIndex >= question.options.length)
      issues.push(`questions ${question.id}: answerIndex is past the last option`);
  }
  if (issues.length) throw new NotesFormatError(issues);
  return result.data;
}

/** The JSON Schema an agent can check its output against (schemas/notes.schema.json). */
export function notesJsonSchema() {
  return z.toJSONSchema(notesFileSchema, { io: "input", unrepresentable: "any" });
}
