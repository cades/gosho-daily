import { PrismaD1 } from "@prisma/adapter-d1";

import {
  PrismaClient as BaseClient,
  type Completion as CompletionRow,
  type Delivery as DeliveryRow,
  type EntityPage as EntityPageRow,
  type ExamQuestion as ExamQuestionRow,
  type Gosho as GoshoRow,
  type Paragraph as ParagraphRow,
  type Place as PlaceRow,
  type Reading as ReadingRow,
} from "./generated/prisma/client";
import { jsonArray } from "./json";

const strings = <K extends string>(field: K) => ({
  needs: { [field]: true } as { [P in K]: true },
  compute: (row: { [P in K]: unknown }) => jsonArray<string>(row[field] as never),
});
const numbers = <K extends string>(field: K) => ({
  needs: { [field]: true } as { [P in K]: true },
  compute: (row: { [P in K]: unknown }) => jsonArray<number>(row[field] as never),
});

/**
 * D1 is SQLite and has no array columns, so lists are stored as JSON, and
 * Prisma types a JSON column as any JSON value. The values read back are the
 * arrays that were written, so this extension exists only to give the client
 * array types: the rest of the app sees `string[]` and `number[]` as it did
 * on Postgres. It is never applied at runtime (`createGoshoClient` casts),
 * because Prisma wraps results of a result extension in proxies, which React
 * refuses to pass to client components.
 */
function withArrays(client: BaseClient) {
  return client.$extends({
    result: {
      gosho: { aliases: strings("aliases"), recipientPeople: strings("recipientPeople") },
      place: { aliases: strings("aliases") },
      entityPage: {
        aliases: strings("aliases"),
        received: strings("received"),
        mentioned: strings("mentioned"),
      },
      paragraph: { pages: numbers("pages") },
      reading: { paragraphIds: strings("paragraphIds") },
      delivery: { paragraphIds: strings("paragraphIds") },
      completion: { paragraphIds: strings("paragraphIds") },
      examQuestion: { options: strings("options"), answers: strings("answers") },
    },
  });
}

export type PrismaClient = ReturnType<typeof withArrays>;

export function createGoshoClient(database: D1Database): PrismaClient {
  return new BaseClient({
    adapter: new PrismaD1(database),
  }) as unknown as PrismaClient;
}

export * from "./generated/prisma/client";

// The model types as the extended client returns them: lists are arrays.
type WithArrays<Row, Strings extends keyof Row, Numbers extends keyof Row = never> =
  Omit<Row, Strings | Numbers> & { [K in Strings]: string[] } & { [K in Numbers]: number[] };
export type Gosho = WithArrays<GoshoRow, "aliases" | "recipientPeople">;
export type Place = WithArrays<PlaceRow, "aliases">;
export type EntityPage = WithArrays<EntityPageRow, "aliases" | "received" | "mentioned">;
export type Paragraph = WithArrays<ParagraphRow, never, "pages">;
export type Reading = WithArrays<ReadingRow, "paragraphIds">;
export type Delivery = WithArrays<DeliveryRow, "paragraphIds">;
export type Completion = WithArrays<CompletionRow, "paragraphIds">;
export type ExamQuestion = WithArrays<ExamQuestionRow, "options" | "answers">;
export { isUniqueViolation, createOrSkip } from "./unique";
export { jsonArray } from "./json";

/**
 * Runs steps one after another on the same client. It marks the places that
 * used a transaction on Postgres: D1 ignores transactions, so each caller is
 * written so that a run that stops halfway is safe or is finished by the
 * next run, and says why next to the call.
 */
export function inSequence<T>(
  client: PrismaClient,
  steps: (client: PrismaClient) => Promise<T>,
): Promise<T> {
  return steps(client);
}
