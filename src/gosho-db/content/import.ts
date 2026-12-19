import { Prisma, inSequence } from "../index";
import type { GoshoStatus, PrismaClient } from "../index";
import type {
  ContentFile,
  ContentGosho,
  ContentParagraph,
  ContentReading,
} from "./format";
import { validateContent } from "./validate";
import type { ValidationIssue } from "./validate";

export type ImportOptions = {
  allowUnapproved: boolean;
  includeReview?: boolean;
  force: boolean;
  now?: Date;
};

export type ImportSummary = {
  releaseId: number;
  gosho: { upserted: number; retired: number };
  paragraphs: { upserted: number };
  readings: { upserted: number; retired: number; revived: number };
  routes: { upserted: number; retired: number };
  dictionaryEntries: number;
  examQuestions: number;
  goshoWithFigures: number;
  entityPages: number;
};

export type ImportIssue =
  | ValidationIssue
  | { code: "STALE_FILE"; message: string }
  | { code: "OLDER_SCHEMA"; message: string };

export class ImportRefusedError extends Error {
  readonly issues: ImportIssue[];

  constructor(issues: ImportIssue[]) {
    super(
      `Import refused:\n${issues.map((i) => `${i.code}: ${i.message}`).join("\n")}`,
    );
    this.name = "ImportRefusedError";
    this.issues = issues;
  }
}

// D1 allows at most 100 bound parameters in one statement; a paragraph row
// takes 8.
const PARAGRAPH_BATCH_SIZE = 12;

type Tx = PrismaClient;

const GOSHO_STATUS_COLUMN = {
  approved: "APPROVED",
  review: "REVIEW",
  draft: "DRAFT",
} as const satisfies Record<ContentGosho["status"], GoshoStatus>;

function goshoData(gosho: ContentGosho) {
  return {
    number: gosho.number,
    title: gosho.title,
    aliases: gosho.aliases,
    volume: gosho.volume,
    firstPage: gosho.firstPage,
    lastPage: gosho.lastPage,
    writtenText: gosho.written.text,
    writtenSortDate: gosho.written.sortDate,
    writtenPrecision: gosho.written.precision,
    writtenLeapMonth: gosho.written.leapMonth,
    age: gosho.age,
    recipient: gosho.recipient,
    summary: gosho.summary,
    background: gosho.background,
    outline: gosho.outline,
    terms: gosho.terms,
    sutraQuotes: gosho.sutraQuotes,
    links: gosho.links,
    status: GOSHO_STATUS_COLUMN[gosho.status],
    reviewedAt: gosho.reviewedAt,
    writtenAtPlace: gosho.writtenAt?.place ?? null,
    writtenAtSource: gosho.writtenAt?.source ?? null,
    recipientPeople: gosho.recipientPeople,
    figures: gosho.figures ?? Prisma.DbNull,
    figureChars: gosho.figureChars,
    retiredAt: null,
  };
}

async function upsertParagraphs(
  tx: Tx,
  paragraphs: ContentParagraph[],
): Promise<void> {
  for (let i = 0; i < paragraphs.length; i += PARAGRAPH_BATCH_SIZE) {
    const rows = paragraphs
      .slice(i, i + PARAGRAPH_BATCH_SIZE)
      .map(
        (p) =>
          Prisma.sql`(${p.id}, ${p.goshoId}, ${p.order}, ${p.volume}, ${p.page}, ${JSON.stringify(p.pages)}, ${p.classical}, ${p.vernacular})`,
      );
    await tx.$executeRaw`
      INSERT INTO "Paragraph"
        ("id", "goshoId", "order", "volume", "page", "pages", "classical", "vernacular")
      VALUES ${Prisma.join(rows)}
      ON CONFLICT ("id") DO UPDATE SET
        "goshoId" = excluded."goshoId",
        "order" = excluded."order",
        "volume" = excluded."volume",
        "page" = excluded."page",
        "pages" = excluded."pages",
        "classical" = excluded."classical",
        "vernacular" = excluded."vernacular"`;
  }
}

function paragraphIdsOfReading(
  reading: ContentReading,
  goshoParagraphs: ContentParagraph[],
): string[] {
  const first = goshoParagraphs.find((p) => p.id === reading.firstParagraphId);
  const last = goshoParagraphs.find((p) => p.id === reading.lastParagraphId);
  return goshoParagraphs
    .filter((p) => p.order >= first!.order && p.order <= last!.order)
    .map((p) => p.id);
}

async function upsertReadings(
  tx: Tx,
  content: ContentFile,
): Promise<{ upserted: number; revived: number }> {
  const retiredBefore = new Set(
    (
      await tx.reading.findMany({
        where: { retiredAt: { not: null } },
        select: { id: true },
      })
    ).map((r) => r.id),
  );
  const paragraphsByGosho = new Map<string, ContentParagraph[]>();
  for (const paragraph of content.paragraphs) {
    const list = paragraphsByGosho.get(paragraph.goshoId) ?? [];
    list.push(paragraph);
    paragraphsByGosho.set(paragraph.goshoId, list);
  }

  let upserted = 0;
  let revived = 0;
  for (const gosho of content.gosho) {
    const goshoParagraphs = (paragraphsByGosho.get(gosho.id) ?? [])
      .slice()
      .sort((a, b) => a.order - b.order);
    for (const reading of gosho.readings) {
      const data = {
        goshoId: gosho.id,
        seq: reading.seq,
        title: reading.title,
        firstParagraphId: reading.firstParagraphId,
        lastParagraphId: reading.lastParagraphId,
        paragraphIds: paragraphIdsOfReading(reading, goshoParagraphs),
        pageCount: reading.pageCount,
        figureChars: reading.figureChars,
        retiredAt: null,
      };
      await tx.reading.upsert({
        where: { id: reading.id },
        create: { id: reading.id, ...data },
        update: data,
      });
      upserted += 1;
      if (retiredBefore.has(reading.id)) revived += 1;
    }
  }
  return { upserted, revived };
}

async function upsertRoutes(tx: Tx, content: ContentFile): Promise<void> {
  const routeIds = content.routes.map((r) => r.id);
  await tx.routeItem.deleteMany({ where: { routeId: { in: routeIds } } });
  for (const [index, route] of content.routes.entries()) {
    const data = {
      title: route.title,
      description: route.description,
      position: index,
      retiredAt: null,
    };
    await tx.route.upsert({
      where: { id: route.id },
      create: { id: route.id, ...data },
      update: data,
    });
    await tx.routeItem.createMany({
      data: route.readingIds.map((readingId, position) => ({
        routeId: route.id,
        position,
        readingId,
      })),
    });
  }
}

async function replaceOrientationEntities(
  tx: Tx,
  content: ContentFile,
): Promise<void> {
  await tx.place.deleteMany();
  await tx.place.createMany({
    data: content.places.map((place) => ({
      name: place.name,
      aliases: place.aliases,
      lon: place.coords[0],
      lat: place.coords[1],
      scale: place.scale,
      stays: place.stays,
    })),
  });
  await tx.event.deleteMany();
  await tx.event.createMany({ data: content.events });
  await tx.person.deleteMany();
  await tx.person.createMany({ data: content.people });
}

async function replaceEntityPages(
  tx: Tx,
  content: ContentFile,
): Promise<number> {
  await tx.entityPage.deleteMany();
  const { count } = await tx.entityPage.createMany({
    data: content.entityPages,
  });
  return count;
}

async function replaceExamQuestions(
  tx: Tx,
  content: ContentFile,
): Promise<number> {
  await tx.examQuestion.deleteMany();
  await tx.examQuestion.createMany({
    data: content.questions.map((q) => ({
      id: q.id,
      examId: q.examId,
      exam: q.exam,
      year: q.year,
      kind: q.kind,
      passage: q.passage,
      stem: q.stem,
      options: q.kind === "choice" ? q.options : [],
      answerIndex: q.kind === "choice" ? q.answerIndex : null,
      answers: q.kind === "fill" ? q.answers : [],
    })),
  });
  await tx.examQuestionReading.createMany({
    data: content.questions.flatMap((q) =>
      q.readingIds.map((readingId) => ({ questionId: q.id, readingId })),
    ),
  });
  return content.questions.length;
}

async function assertNotOlder(
  client: PrismaClient,
  content: ContentFile,
): Promise<void> {
  const latest = await client.contentRelease.findFirst({
    orderBy: { id: "desc" },
  });
  if (!latest) return;
  const generatedAt = new Date(content.generatedAt);
  const issues: ImportIssue[] = [];
  if (generatedAt.getTime() <= latest.generatedAt.getTime())
    issues.push({
      code: "STALE_FILE",
      message: `The file was generated at ${generatedAt.toISOString()}, which is not later than the last imported release (${latest.generatedAt.toISOString()}). Use --force to import it anyway.`,
    });
  if (content.schemaVersion < latest.schemaVersion)
    issues.push({
      code: "OLDER_SCHEMA",
      message: `The file is schemaVersion ${content.schemaVersion}, older than the last imported release (${latest.schemaVersion}). Importing it removes what only newer versions carry: places, events, people, writing places, figures and entity pages. Use --force to import it anyway.`,
    });
  if (issues.length > 0) throw new ImportRefusedError(issues);
}

export async function importContent(
  client: PrismaClient,
  content: ContentFile,
  options: ImportOptions,
): Promise<ImportSummary> {
  const includeReview = options.includeReview ?? false;
  const issues = validateContent(content, {
    allowUnapproved: options.allowUnapproved,
    includeReview,
  });
  if (issues.length > 0) throw new ImportRefusedError(issues);

  if (!options.force) await assertNotOlder(client, content);
  const generatedAt = new Date(content.generatedAt);

  const now = options.now ?? new Date();

  // D1 has no transactions. Every step is an upsert or a replace, and the
  // release row is written last, so an import that stops halfway leaves no
  // release behind and the same file can simply be imported again.
  return inSequence(client, async (tx) => {
      for (const gosho of content.gosho) {
        const data = goshoData(gosho);
        await tx.gosho.upsert({
          where: { id: gosho.id },
          create: { id: gosho.id, ...data },
          update: data,
        });
      }
      await upsertParagraphs(tx, content.paragraphs);
      const readings = await upsertReadings(tx, content);

      const goshoIds = content.gosho.map((g) => g.id);
      const readingIds = content.gosho.flatMap((g) =>
        g.readings.map((r) => r.id),
      );
      const routeIds = content.routes.map((r) => r.id);
      const goshoRetired = await tx.gosho.updateMany({
        where: { retiredAt: null, id: { notIn: goshoIds } },
        data: { retiredAt: now },
      });
      const readingsRetired = await tx.reading.updateMany({
        where: { retiredAt: null, id: { notIn: readingIds } },
        data: { retiredAt: now },
      });
      const routesRetired = await tx.route.updateMany({
        where: { retiredAt: null, id: { notIn: routeIds } },
        data: { retiredAt: now },
      });
      await upsertRoutes(tx, content);

      await tx.dictionaryEntry.deleteMany();
      await tx.dictionaryEntry.createMany({
        data: content.dictionary.map((row) => ({
          headword: row.headword,
          entryHeadword: row.entryHeadword,
          body: row.body,
          url: row.url,
        })),
      });

      await replaceOrientationEntities(tx, content);
      const entityPages = await replaceEntityPages(tx, content);
      const examQuestions = await replaceExamQuestions(tx, content);

      const counts = {
        gosho: { upserted: content.gosho.length, retired: goshoRetired.count },
        paragraphs: { upserted: content.paragraphs.length },
        readings: {
          upserted: readings.upserted,
          retired: readingsRetired.count,
          revived: readings.revived,
        },
        routes: {
          upserted: content.routes.length,
          retired: routesRetired.count,
        },
        dictionaryEntries: content.dictionary.length,
        examQuestions,
        goshoWithFigures: content.gosho.filter((g) => g.figures !== null)
          .length,
        entityPages,
      };
      const release = await tx.contentRelease.create({
        data: {
          schemaVersion: content.schemaVersion,
          generatedAt,
          allowUnapproved: options.allowUnapproved,
          includeReview,
          counts,
        },
      });
      return { releaseId: release.id, ...counts };
  });
}
