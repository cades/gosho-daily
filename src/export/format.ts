import { z } from "zod";

/**
 * The file a reader downloads from Settings and can import into any
 * gosho-daily, theirs or a new one. Other apps may write it too, so it is
 * documented as a JSON Schema (schemas/export.schema.json).
 *
 * Version 2 adds where each reading is in the book (`location`), so a file
 * can be imported into a database whose readings have other ids: the import
 * then finds the readings on the same pages.
 */

export const EXPORT_FORMAT = "gosho-daily-export";
export const EXPORT_VERSION = 2;

const timestamp = z.iso.datetime({ offset: true }).describe("ISO 8601 with a time zone");

const location = z
  .strictObject({
    volume: z.number().int().min(1).describe("Volume of the 御書文白並列本: 1 to 6, and 7 for 別冊"),
    firstPage: z.number().int().min(1),
    lastPage: z.number().int().min(1),
  })
  .describe("The pages a reading covers in the 御書文白並列本 (the page numbers cht.sgilibrary.org uses)");

const readingRef = {
  readingId: z.string().min(1).describe("The reading's id in the app that wrote the file"),
  readingTitle: z.string().nullable(),
  goshoId: z.string().min(1),
  goshoTitle: z.string(),
  location: location.nullable().optional().describe("Needed to import into a database with other reading ids"),
};

export const exportSchema = z.strictObject({
  format: z.literal(EXPORT_FORMAT),
  version: z.union([z.literal(1), z.literal(2)]),
  exportedAt: timestamp,
  settings: z
    .strictObject({
      status: z.enum(["ACTIVE", "PAUSED", "UNSUBSCRIBED"]),
      intervalDays: z.number().int().min(1),
      sendMinute: z.number().int().min(0).max(1439).describe("Minutes after midnight, the reader's time"),
      currentRouteId: z.string().nullable(),
      onboardedAt: timestamp.nullable(),
    })
    .nullable(),
  notes: z.array(
    z.strictObject({
      id: z.string().min(1),
      ...readingRef,
      paragraphId: z.string().nullable(),
      paragraphPage: z.number().int().min(1).nullable().optional().describe("The page of paragraphId, if any"),
      body: z.string(),
      createdAt: timestamp,
      updatedAt: timestamp,
    }),
  ),
  completions: z.array(
    z.strictObject({
      ...readingRef,
      paragraphIds: z.array(z.string()),
      completedAt: timestamp,
    }),
  ),
  deliveries: z
    .array(
      z.strictObject({
        id: z.string().min(1),
        ...readingRef,
        routeId: z.string().nullable(),
        sentAt: timestamp,
        outcome: z.enum(["OPEN", "COMPLETED", "SWAPPED"]),
        closedAt: timestamp.nullable(),
      }),
    )
    .default([]),
  badges: z
    .array(
      z.strictObject({
        badgeId: z.string().min(1),
        title: z.string(),
        description: z.string(),
        awardedAt: timestamp,
      }),
    )
    .default([]),
  dailyPractice: z
    .array(
      z.strictObject({
        day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        gongyoAt: timestamp.nullable(),
        goal: z.string().nullable(),
      }),
    )
    .default([]),
});

export type UserExportFile = z.infer<typeof exportSchema>;

export class UserExportFormatError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(issues.join("\n"));
    this.name = "UserExportFormatError";
    this.issues = issues;
  }
}

export function parseUserExport(json: unknown): UserExportFile {
  const result = exportSchema.safeParse(json);
  if (!result.success)
    throw new UserExportFormatError(
      result.error.issues
        .slice(0, 20)
        .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`),
    );
  return result.data;
}

export function exportJsonSchema() {
  return {
    ...z.toJSONSchema(exportSchema, { io: "input", unrepresentable: "any" }),
    title: `gosho-daily export, version ${EXPORT_VERSION}`,
  };
}
