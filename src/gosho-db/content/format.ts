import { z } from "zod";

import { entityPageSchema, figureCardSchema } from "./figures";
import { writtenSchema } from "./written";

const version = z.enum(["classical", "vernacular"]);

export const outlineItemSchema = z.object({
  label: z.string(),
  firstParagraphId: z.string().min(1),
  lastParagraphId: z.string().min(1),
  summary: z.string(),
});

const occurrenceSchema = z.object({
  paragraphId: z.string().min(1),
  version,
  start: z.number().int(),
  end: z.number().int(),
});

export const goshoTermSchema = z.object({
  headword: z.string().min(1),
  occurrences: z.array(occurrenceSchema),
});

export const sutraQuoteSchema = z.object({
  paragraphId: z.string().min(1),
  version,
  start: z.number().int(),
  end: z.number().int(),
  sutra: z.string(),
  chapter: z.string(),
  passage: z.string(),
  method: version,
  url: z.string().min(1),
});

export const linkSchema = z.object({
  title: z.string(),
  url: z.string().min(1),
});

const readingSchema = z.object({
  id: z.string().min(1),
  seq: z.number().int().min(1),
  title: z.string().nullable(),
  firstParagraphId: z.string().min(1),
  lastParagraphId: z.string().min(1),
  pageCount: z.number().int().min(1),
  figureChars: z.number().int().min(0).nullable().default(null),
});

const writtenAtSchema = z.object({
  place: z.string().min(1),
  source: z.string(),
});

const goshoSchema = z.object({
  id: z.string().min(1),
  number: z.string().nullable(),
  title: z.string(),
  aliases: z.array(z.string()),
  volume: z.number().int(),
  firstPage: z.number().int(),
  lastPage: z.number().int(),
  written: writtenSchema,
  age: z.string(),
  recipient: z.string(),
  status: z.enum(["approved", "review", "draft"]),
  reviewedAt: z.string().nullable(),
  summary: z.string(),
  background: z.string(),
  outline: z.array(outlineItemSchema),
  readings: z.array(readingSchema),
  terms: z.array(goshoTermSchema),
  sutraQuotes: z.array(sutraQuoteSchema),
  links: z.array(linkSchema),
  writtenAt: writtenAtSchema.nullable().default(null),
  recipientPeople: z.array(z.string()).default([]),
  figures: z.array(figureCardSchema).min(1).nullable().default(null),
  figureChars: z.number().int().min(0).nullable().default(null),
});

const paragraphSchema = z.object({
  id: z.string().min(1),
  goshoId: z.string().min(1),
  order: z.number().int().min(1),
  volume: z.number().int(),
  page: z.number().int(),
  pages: z.array(z.number().int()),
  classical: z.string(),
  vernacular: z.string(),
});

const dictionaryRowSchema = z.object({
  headword: z.string().min(1),
  entryHeadword: z.string().min(1),
  body: z.string(),
  url: z.string().min(1),
});

const routeSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  description: z.string(),
  readingIds: z.array(z.string()),
});

const partialDate = z
  .string()
  .regex(/^\d{4}(-\d{2}(-\d{2})?)?$/, "expected YYYY, YYYY-MM or YYYY-MM-DD");
const optionalPartialDate = z.union([z.literal(""), partialDate]);

export const staySchema = z.object({
  from: partialDate,
  to: partialDate,
  source: z.string(),
});

export const placeSchema = z.object({
  name: z.string().min(1),
  aliases: z.array(z.string()),
  coords: z.tuple([z.number(), z.number()]),
  scale: z.enum(["point", "area"]),
  stays: z.array(staySchema),
});

const eventSchema = z.object({
  name: z.string().min(1),
  label: z.string(),
  date: partialDate,
  dateEnd: optionalPartialDate,
  place: z.string().nullable(),
  withDaishonin: z.boolean(),
  source: z.string(),
});

export const homeSchema = z.object({
  place: z.string().min(1),
  source: z.string(),
  from: optionalPartialDate,
  to: optionalPartialDate,
});

const personSchema = z.object({
  name: z.string().min(1),
  homes: z.array(homeSchema),
});

export const examQuestionBase = {
  id: z.string().min(1),
  examId: z.string().min(1),
  exam: z.string().min(1),
  year: z.number().int(),
  passage: z.string().nullable(),
  stem: z.string().min(1),
  readingIds: z.array(z.string().min(1)).min(1),
};

export const examQuestionSchema = z.discriminatedUnion("kind", [
  z.object({
    ...examQuestionBase,
    kind: z.literal("choice"),
    options: z.array(z.string().min(1)).min(2),
    answerIndex: z.number().int().min(0),
  }),
  z.object({
    ...examQuestionBase,
    kind: z.literal("fill"),
    answers: z.array(z.string().min(1)).min(1),
  }),
]);

export const contentFileSchema = z.object({
  schemaVersion: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  generatedAt: z.iso.datetime({ offset: true }),
  gosho: z.array(goshoSchema),
  paragraphs: z.array(paragraphSchema),
  dictionary: z.array(dictionaryRowSchema),
  routes: z.array(routeSchema),
  places: z.array(placeSchema).default([]),
  events: z.array(eventSchema).default([]),
  people: z.array(personSchema).default([]),
  questions: z.array(examQuestionSchema).default([]),
  entityPages: z.array(entityPageSchema).default([]),
});

export type ContentFile = z.infer<typeof contentFileSchema>;
export type ContentGosho = z.infer<typeof goshoSchema>;
export type ContentParagraph = z.infer<typeof paragraphSchema>;
export type ContentReading = z.infer<typeof readingSchema>;
export type ContentRoute = z.infer<typeof routeSchema>;
export type DictionaryRow = z.infer<typeof dictionaryRowSchema>;
export type ContentPlace = z.infer<typeof placeSchema>;
export type ContentEvent = z.infer<typeof eventSchema>;
export type ContentPerson = z.infer<typeof personSchema>;
export type ContentExamQuestion = z.infer<typeof examQuestionSchema>;

export class ContentFormatError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Invalid content.json:\n${issues.join("\n")}`);
    this.name = "ContentFormatError";
    this.issues = issues;
  }
}

export function parseContentFile(json: unknown): ContentFile {
  const result = contentFileSchema.safeParse(json);
  if (!result.success) {
    throw new ContentFormatError(
      result.error.issues.map(
        (issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`,
      ),
    );
  }
  return result.data;
}
