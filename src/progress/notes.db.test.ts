import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

import type { PrismaClient } from "~/gosho-db";
import {
  importContent,
  sampleContent,
  sampleContentRecut,
} from "~/gosho-db/content";
import { startTestDatabase, truncateAll } from "~/gosho-db/testing";
import type { TestDatabase } from "~/gosho-db/testing";

import {
  NoteNotFoundError,
  NoteValidationError,
  createNote,
  deleteNote,
  listNotes,
  loadNotesByGosho,
  updateNote,
} from "./notes";

let database: TestDatabase;
let client: PrismaClient;
const readingId = "902@9-3-1";

beforeAll(async () => {
  database = await startTestDatabase();
  client = database.client;
});
afterAll(async () => {
  await database.stop();
});
beforeEach(async () => {
  await truncateAll(client);
  await importContent(client, sampleContent(), {
    allowUnapproved: true,
    force: false,
  });
});

test("creates a trimmed note for the reading and for a paragraph", async () => {
  const { note: whole } = await createNote(client, "m1", {
    readingId,
    paragraphId: null,
    body: "  測試筆記  ",
  });
  const { note: para } = await createNote(client, "m1", {
    readingId,
    paragraphId: "9-3-2",
    body: "段落筆記",
  });
  expect(whole).toMatchObject({ body: "測試筆記", paragraphId: null });
  expect(para.paragraphId).toBe("9-3-2");
  expect(
    (await listNotes(client, "m1", { readingId })).map((n) => n.id),
  ).toEqual([whole.id, para.id]);
});

test("rejects a paragraph that is not in the reading", async () => {
  await expect(
    createNote(client, "m1", { readingId, paragraphId: "9-1-1", body: "x" }),
  ).rejects.toBeInstanceOf(NoteValidationError);
});

test("rejects empty, whitespace-only and over-long bodies", async () => {
  for (const body of ["", "   ", "字".repeat(5001)])
    await expect(
      createNote(client, "m1", { readingId, paragraphId: null, body }),
    ).rejects.toBeInstanceOf(NoteValidationError);
  await expect(
    createNote(client, "m1", {
      readingId,
      paragraphId: null,
      body: "字".repeat(5000),
    }),
  ).resolves.toBeDefined();
  expect(await client.note.count()).toBe(1);
});

test("updates own note and validates the new body", async () => {
  const { note } = await createNote(client, "m1", {
    readingId,
    paragraphId: null,
    body: "舊",
  });
  const updated = await updateNote(client, "m1", note.id, " 新 ");
  expect(updated.body).toBe("新");
  expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(
    note.updatedAt.getTime(),
  );
  await expect(updateNote(client, "m1", note.id, "  ")).rejects.toBeInstanceOf(
    NoteValidationError,
  );
});

test("another member's note cannot be changed or deleted", async () => {
  const { note } = await createNote(client, "m1", {
    readingId,
    paragraphId: null,
    body: "私人",
  });
  await expect(updateNote(client, "m2", note.id, "改")).rejects.toBeInstanceOf(
    NoteNotFoundError,
  );
  await expect(deleteNote(client, "m2", note.id)).rejects.toBeInstanceOf(
    NoteNotFoundError,
  );
  expect(await listNotes(client, "m2")).toEqual([]);
  expect((await listNotes(client, "m1"))[0]!.body).toBe("私人");
});

test("deleted notes are soft-deleted and disappear from the list", async () => {
  const { note } = await createNote(client, "m1", {
    readingId,
    paragraphId: null,
    body: "將刪除",
  });
  await deleteNote(client, "m1", note.id);
  expect(await listNotes(client, "m1")).toEqual([]);
  expect(
    (await client.note.findUniqueOrThrow({ where: { id: note.id } })).deletedAt,
  ).not.toBeNull();
  await expect(updateNote(client, "m1", note.id, "x")).rejects.toBeInstanceOf(
    NoteNotFoundError,
  );
  await expect(deleteNote(client, "m1", note.id)).rejects.toBeInstanceOf(
    NoteNotFoundError,
  );
});

test("a retired reading takes notes only from members with records on it", async () => {
  await client.completion.create({
    data: { memberId: "m1", readingId, paragraphIds: ["9-3-1", "9-3-2"] },
  });
  await importContent(client, sampleContentRecut(), {
    allowUnapproved: true,
    force: true,
  });
  expect(
    (await client.reading.findUniqueOrThrow({ where: { id: readingId } }))
      .retiredAt,
  ).not.toBeNull();
  await expect(
    createNote(client, "m2", { readingId, paragraphId: null, body: "x" }),
  ).rejects.toBeInstanceOf(NoteValidationError);
  expect(await client.note.count()).toBe(0);
  await expect(
    createNote(client, "m1", { readingId, paragraphId: null, body: "有紀錄" }),
  ).resolves.toMatchObject({ note: { body: "有紀錄" } });
});

test("groups notes by gosho in book order, oldest first, without deleted ones", async () => {
  const write = async (inReading: string, body: string, memberId = "m1") =>
    (
      await createNote(client, memberId, {
        readingId: inReading,
        paragraphId: null,
        body,
      })
    ).note;
  await write("902@9-3-1", "篇二後段");
  await write("902@9-2-1", "篇二前段");
  await write("901@9-1-1", "篇一");
  await write("901@9-1-1", "別人的", "m2");
  await deleteNote(client, "m1", (await write("901@9-1-1", "刪掉")).id);

  const groups = await loadNotesByGosho(client, "m1");

  expect(
    groups.map(({ gosho, notes }) => [
      gosho.title,
      notes.map(({ readingId: inReading, body }) => [inReading, body]),
    ]),
  ).toEqual([
    ["測試篇一", [["901@9-1-1", "篇一"]]],
    [
      "測試篇二",
      [
        ["902@9-3-1", "篇二後段"],
        ["902@9-2-1", "篇二前段"],
      ],
    ],
  ]);
});

test("a member whose only note is deleted has no groups", async () => {
  const { note } = await createNote(client, "m1", {
    readingId,
    paragraphId: null,
    body: "刪掉",
  });
  await deleteNote(client, "m1", note.id);
  expect(await loadNotesByGosho(client, "m1")).toEqual([]);
});
