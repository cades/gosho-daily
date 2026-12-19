import { describe, expect, test } from "vitest";

import type { FigureBlockOf } from "~/gosho-db/content";

import { readAloud, renderBlock, renderBlocks } from "./renderBlock";

describe("a group of people shown as circles", () => {
  const person = (name: string) => ({
    name,
    line: null,
    page: null,
    term: null,
    sources: [],
  });
  const people: FigureBlockOf<"people"> = {
    type: "people",
    heading: null,
    groups: [
      {
        label: "六老僧",
        receives: false,
        look: "chips",
        partial: false,
        note: "大詞典另有一說",
        noteSources: [],
        people: [person("日昭"), person("日朗")],
      },
    ],
  };

  test("shows the note below them", () => {
    expect(readAloud(people)).toContain("日朗大詞典另有一說");
  });

  test("tells people with the same first character apart", () => {
    const html = renderBlock(people);
    expect(html).toContain(">昭</span>");
    expect(html).toContain(">朗</span>");
  });
});

describe("the line from a letter to the people below it", () => {
  type Group = FigureBlockOf<"people">["groups"][number];
  const group = (label: string, receives: boolean): Group => ({
    label,
    receives,
    look: "rows",
    partial: false,
    note: null,
    noteSources: [],
    people: [{ name: label, line: null, page: null, term: null, sources: [] }],
  });
  const letter: FigureBlockOf<"letter"> = {
    type: "letter",
    heading: null,
    quote: "雪深，無人來訪。",
    signature: null,
    address: null,
    missing: null,
    sources: [],
  };
  const linked = (...groups: Group[]) =>
    [
      ...renderBlocks([
        letter,
        { type: "people", heading: null, groups },
      ]).matchAll(/data-linked-to-letter=[^]*?<p[^>]*>([^<]*)</g),
    ].map(([, label]) => label);

  test("reaches only those the letter was sent to", () => {
    expect(linked(group("收信的寺院", true), group("開基", false))).toEqual([
      "收信的寺院",
    ]);
    expect(linked(group("比喻裡的人", false))).toEqual([]);
  });

  test("does not run past someone else to reach the recipient", () => {
    expect(linked(group("轉交的人", false), group("收信人", true))).toEqual([]);
  });

  test("still shows everyone", () => {
    const text = renderBlocks([
      letter,
      {
        type: "people",
        heading: null,
        groups: [group("收信人", true), group("開基", false)],
      },
    ]);
    expect(text).toContain("開基");
  });
});

describe("people without an explanation to open", () => {
  const explained = {
    kind: "person" as const,
    name: "日興",
    line: "",
    facts: "",
    headword: null,
  };
  const html = renderBlocks(
    [
      {
        type: "people",
        heading: null,
        groups: [
          {
            label: "六人",
            receives: false,
            look: "chips",
            partial: false,
            note: null,
            noteSources: [],
            people: [
              {
                name: "日興",
                line: null,
                page: { kind: "person", name: "日興" },
                term: null,
                sources: [],
              },
              { name: "日乘", line: null, page: null, term: null, sources: [] },
            ],
          },
        ],
      },
    ],
    [explained],
  );

  test("have the same circle as everyone else", () => {
    expect(html.match(/aria-haspopup/g)).toHaveLength(1);
    const circles = [...html.matchAll(/class="([^"]*rounded-full[^"]*)"/g)];
    expect(circles).toHaveLength(2);
    expect(circles[1]![1]).toBe(circles[0]![1]);
  });
});
