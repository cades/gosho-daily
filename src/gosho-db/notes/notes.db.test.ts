import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { importContent } from "../content/import";
import { sampleContentV3 } from "../content/sample";
import { startTestDatabase, truncateAll, type TestDatabase } from "../testing";

import { NotesFormatError, notesJsonSchema, parseNotesFile } from "./format";
import { goshoText } from "./goshoText";
import { importNotes } from "./import";

const read = async (path: string) =>
  readFile(new URL(`../../../${path}`, import.meta.url), "utf8");
const example = async () => JSON.parse(await read("examples/notes.example.json"));

let db: TestDatabase;
const exampleLinks = () =>
  db.client.examQuestionReading.count({ where: { questionId: { startsWith: "example-" } } });

beforeAll(async () => {
  db = await startTestDatabase();
}, 60_000);
afterAll(async () => {
  await db?.stop();
});
beforeEach(async () => {
  await truncateAll(db.client);
  await importContent(db.client, sampleContentV3(), { allowUnapproved: true });
});

describe("notes files", () => {
  it("the committed JSON Schema matches the format", async () => {
    expect(JSON.parse(await read("schemas/notes.schema.json"))).toEqual(notesJsonSchema());
  });

  it("the example imports, marks the gosho as AI-made and keeps its sources", async () => {
    const summary = await importNotes(db.client, parseNotesFile(await example()));
    expect(summary).toEqual({ gosho: 1, questions: 2 });
    const gosho = await db.client.gosho.findUniqueOrThrow({ where: { id: "901" } });
    expect(gosho.notesBy).toBe("ai");
    expect(gosho.summary).toContain("範例概要");
    expect(gosho.notesSources).toEqual([
      { title: "御書第 9 冊第 1 頁（範例）", url: "https://cht.sgilibrary.org/letter_detail/1?volumes=1" },
    ]);
    const question = await db.client.examQuestion.findUniqueOrThrow({ where: { id: "example-2026-1" } });
    expect(question.sourceUrl).toBe("https://www.twsgi.org.tw/buddha-detail.php?b_id=1742");
    expect(await exampleLinks()).toBe(2);
  });

  it("importing twice gives the same result", async () => {
    const notes = parseNotesFile(await example());
    await importNotes(db.client, notes);
    await importNotes(db.client, notes);
    expect(await db.client.examQuestion.count({ where: { examId: "example-2026" } })).toBe(2);
    expect(await exampleLinks()).toBe(2);
  });

  it("refuses notes without a link to the official page", async () => {
    const data = await example();
    data.gosho[0].sources = [{ title: "別的網站", url: "https://example.com/page" }];
    expect(() => parseNotesFile(data)).toThrow(NotesFormatError);
  });

  it("refuses a question without its official source", async () => {
    const data = await example();
    delete data.questions[0].source;
    expect(() => parseNotesFile(data)).toThrow(/source/);
  });

  it("refuses paragraphs and readings that are not the gosho's", async () => {
    const data = await example();
    data.gosho[0].outline[0].firstParagraphId = "9-2-1";
    data.questions[0].readingIds = ["no-such-reading"];
    await expect(importNotes(db.client, parseNotesFile(data))).rejects.toThrow(
      /not this gosho's[\s\S]*no reading no-such-reading/,
    );
  });

  it("gives an agent the gosho's paragraphs with their ids and official pages", async () => {
    const text = await goshoText(db.client, "901");
    expect(text?.paragraphs[0]).toMatchObject({ id: "9-1-1" });
    expect(text?.paragraphs[0].officialUrl).toMatch(/^https:\/\/cht\.sgilibrary\.org\//);
    expect(text?.readings[0].id).toBe("901@9-1-1");
  });
});
