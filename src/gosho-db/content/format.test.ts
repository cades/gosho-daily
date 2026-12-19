import { describe, expect, test } from "vitest";

import { ContentFormatError, parseContentFile } from "./format";
import {
  sampleContent,
  sampleContentRecut,
  sampleContentV2,
} from "./sample";

function asVersion1File(): Record<string, unknown> {
  const { places, events, people, questions, ...rest } = sampleContent();
  void questions;
  void places;
  void events;
  void people;
  return {
    ...rest,
    gosho: rest.gosho.map(({ writtenAt, recipientPeople, ...gosho }) => {
      void writtenAt;
      void recipientPeople;
      return gosho;
    }),
  };
}

describe("parseContentFile", () => {
  test("rejects another schema version", () => {
    expect(() =>
      parseContentFile({ ...sampleContentV2(), schemaVersion: 4 }),
    ).toThrow(ContentFormatError);
  });

  test("a v1 file still parses and gets empty orientation data", () => {
    const parsed = parseContentFile(asVersion1File());
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.places).toEqual([]);
    expect(parsed.events).toEqual([]);
    expect(parsed.people).toEqual([]);
    expect(parsed.questions).toEqual([]);
    expect(parsed.gosho[0]!.writtenAt).toBeNull();
    expect(parsed.gosho[0]!.recipientPeople).toEqual([]);
  });

  test("a v2 file parses places, events, people and writtenAt", () => {
    const parsed = parseContentFile(sampleContentV2());
    expect(parsed.schemaVersion).toBe(2);
    expect(parsed.places[0]).toEqual({
      name: "一谷",
      aliases: [],
      coords: [138.36, 38.04],
      scale: "point",
      stays: [{ from: "1272-04", to: "1274-03", source: "詞典：一谷" }],
    });
    expect(parsed.events[0]).toMatchObject({
      place: null,
      dateEnd: "1274-03-13",
    });
    expect(parsed.people[0]).toEqual({
      name: "南條時光",
      homes: [{ place: "上野", source: "詞典：南條時光", from: "", to: "" }],
    });
    expect(parsed.gosho[0]!.writtenAt).toEqual({
      place: "一谷",
      source: "詞典：如說修行抄",
    });
    expect(parsed.gosho[0]!.recipientPeople).toEqual(["南條時光"]);
  });

  test("orientation dates must be YYYY, YYYY-MM or YYYY-MM-DD", () => {
    const content = sampleContentV2();
    const event = content.events[0]!;
    const place = content.places[0]!;
    const person = content.people[0]!;
    const home = person.homes[0]!;
    for (const broken of [
      { ...content, events: [{ ...event, date: "1271年" }] },
      { ...content, events: [{ ...event, date: "" }] },
      { ...content, events: [{ ...event, dateEnd: "1274-3-13" }] },
      {
        ...content,
        places: [{ ...place, stays: [{ ...place.stays[0]!, from: "" }] }],
      },
      {
        ...content,
        people: [{ ...person, homes: [{ ...home, to: "弘安" }] }],
      },
    ]) {
      expect(() => parseContentFile(broken)).toThrow(ContentFormatError);
    }
    expect(() =>
      parseContentFile({
        ...content,
        people: [{ ...person, homes: [{ ...home, from: "1274", to: "" }] }],
      }),
    ).not.toThrow();
  });

  test("a place with an unknown scale is rejected", () => {
    const content = sampleContentV2();
    expect(() =>
      parseContentFile({
        ...content,
        places: [{ ...content.places[0]!, scale: "region" }],
      }),
    ).toThrow(ContentFormatError);
  });

  test("reports issues with their path", () => {
    try {
      parseContentFile({ ...sampleContent(), generatedAt: "yesterday" });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ContentFormatError);
      expect((error as ContentFormatError).issues[0]).toContain("generatedAt");
    }
  });

  test("accepts the sample and the recut sample", () => {
    expect(parseContentFile(sampleContent())).toEqual(sampleContent());
    expect(parseContentFile(sampleContentRecut())).toEqual(
      sampleContentRecut(),
    );
    expect(parseContentFile(sampleContentV2())).toEqual(sampleContentV2());
  });

  test("tolerates unknown extra keys", () => {
    expect(() =>
      parseContentFile({ ...sampleContent(), extra: 1 }),
    ).not.toThrow();
  });

  test("sample offsets are UTF-16 indexes that slice to the term", () => {
    const content = sampleContent();
    const paragraph = content.paragraphs.find((p) => p.id === "9-1-1")!;
    const occurrence = content.gosho[0]!.terms[0]!.occurrences[0]!;
    expect(paragraph.vernacular.indexOf("𠮟")).toBeLessThan(occurrence.start);
    expect(paragraph.vernacular.slice(occurrence.start, occurrence.end)).toBe(
      "測試詞語甲",
    );
  });

  test("recut sample is one day later", () => {
    const delta =
      Date.parse(sampleContentRecut().generatedAt) -
      Date.parse(sampleContent().generatedAt);
    expect(delta).toBe(24 * 60 * 60 * 1000);
  });

  test("a v2 file parses choice and fill questions", () => {
    const parsed = parseContentFile(sampleContentV2());
    expect(parsed.questions.map((q) => q.kind)).toEqual(["choice", "fill"]);
  });

  test("a question of an unknown kind is rejected", () => {
    const content = sampleContentV2();
    const broken = { ...content.questions[0]!, kind: "written" };
    expect(() => parseContentFile({ ...content, questions: [broken] })).toThrow(
      ContentFormatError,
    );
  });
});
