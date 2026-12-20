import { expect, test } from "vitest";

import {
  citation,
  dictionaryEntryLabel,
  entityHref,
  legacyReadingId,
  pageLabel,
  readingHref,
  readingIdFromPath,
  resolvePageTag,
  sharedTitleNote,
  sharedTitles,
} from "./labels";

test("labels", () => {
  expect(pageLabel(2, [1])).toBe("第2冊 第1頁");
  expect(pageLabel(2, [1, 2])).toBe("第2冊 第1～2頁");
  expect(citation("如說修行抄", 2, 1)).toBe(
    "（〈如說修行抄〉，《御書文白並列本》第 2 冊第 1 頁）",
  );
  expect(dictionaryEntryLabel("如說修行抄", new Set(["如說修行抄"]))).toBe(
    "大詞典〈如說修行抄〉條目",
  );
  expect(dictionaryEntryLabel("一谷", new Set())).toBe("大詞典「一谷」條目");
  expect(readingHref("042@2-1-1")).toBe("/r/042/2-1-1");
});

test("the supplementary volume is named 別冊, never 第 7 冊", () => {
  expect(pageLabel(7, [81])).toBe("別冊 第81頁");
  expect(citation("御義口傳", 7, 81)).toBe(
    "（〈御義口傳〉，《御書文白並列本》別冊第 81 頁）",
  );
});

test("reading links put the gosho and the first paragraph in separate segments", () => {
  for (const readingId of ["042@2-1-1", "901@9-1-1"]) {
    const [, , goshoId, startId] = readingHref(readingId).split("/");
    expect(readingIdFromPath(goshoId!, startId!)).toBe(readingId);
  }
  expect(readingIdFromPath("%E0%A4%A", "2-1-1")).toBeNull();
});

test("people, places and events have their own pages", () => {
  expect(entityHref({ kind: "person", name: "富木常忍" })).toBe(
    `/people/${encodeURIComponent("富木常忍")}`,
  );
  expect(entityHref({ kind: "place", name: "一谷" })).toMatch(/^\/places\//);
  expect(entityHref({ kind: "event", name: "二月騷動" })).toMatch(
    /^\/events\//,
  );
});

test("old single-segment links name the reading they used to open", () => {
  expect(legacyReadingId("042%402-1-1")).toBe("042@2-1-1");
  expect(legacyReadingId("042@2-1-1")).toBe("042@2-1-1");
  expect(legacyReadingId("042")).toBeNull();
  expect(legacyReadingId("%E0%A4%A")).toBeNull();
});

const ctx = {
  readingId: "A@2-1-1",
  paragraphs: [
    { id: "2-1-1", volume: 2, pages: [1], readingId: "A@2-1-1" },
    { id: "2-1-2", volume: 2, pages: [1, 2], readingId: "A@2-1-1" },
    { id: "2-3-1", volume: 2, pages: [3], readingId: "A@2-3-1" },
    { id: "2-3-2", volume: 2, pages: [3, 4], readingId: "A@2-3-2" },
    { id: "2-4-1", volume: 2, pages: [4], readingId: "A@2-4-1" },
  ],
  index: [
    {
      id: "A",
      volume: 2,
      firstPage: 1,
      lastPage: 4,
      firstReadingId: "A@2-1-1",
    },
    {
      id: "B",
      volume: 2,
      firstPage: 9,
      lastPage: 12,
      firstReadingId: "B@2-9-1",
    },
  ],
};

const page = (volume: number, firstPage: number, lastPage = firstPage) => ({
  kind: "page" as const,
  volume,
  firstPage,
  lastPage,
});

test("a page tag in the supplementary volume falls back to 別冊", () => {
  expect(resolvePageTag(page(7, 81), ctx)).toEqual({
    href: null,
    label: "《御書文白並列本》別冊第 81 頁",
  });
});

test("page tags link inside this reading, to another imported gosho, or nowhere", () => {
  expect(resolvePageTag(page(2, 1), ctx)).toEqual({
    href: "#p-2-1-1",
    label: "第2冊 第1頁",
  });
  expect(resolvePageTag(page(2, 2, 3), ctx)).toEqual({
    href: "#p-2-1-2",
    label: "第2冊 第2～3頁",
  });
  expect(resolvePageTag(page(2, 9), ctx)).toEqual({
    href: "/r/B/2-9-1",
    label: "第2冊 第9頁",
  });
  expect(resolvePageTag(page(1, 229), ctx)).toEqual({
    href: null,
    label: "《御書文白並列本》第 1 冊第 229 頁",
  });
});

test("an unimported page range names the range", () => {
  expect(resolvePageTag(page(1, 229, 231), ctx).label).toBe(
    "《御書文白並列本》第 1 冊第 229～231 頁",
  );
});

test("a page in another reading of the same gosho links to that reading's paragraph", () => {
  expect(resolvePageTag(page(2, 3), ctx)).toEqual({
    href: "/r/A/2-3-1#p-2-3-1",
    label: "第2冊 第3頁",
  });
});

test("a page shared with the current reading stays on this page", () => {
  expect(
    resolvePageTag(page(2, 4), { ...ctx, readingId: "A@2-4-1" }).href,
  ).toBe("#p-2-4-1");
  expect(resolvePageTag(page(2, 4), ctx).href).toBe("/r/A/2-3-2#p-2-3-2");
});

test("paragraphs outside every live reading fall back to the gosho index", () => {
  const retired = ctx.paragraphs.map((p) => ({ ...p, readingId: null }));
  expect(resolvePageTag(page(2, 3), { ...ctx, paragraphs: retired }).href).toBe(
    "/r/A/2-1-1",
  );
});

test("shared titles are told apart by volume", () => {
  const shared = sharedTitles([
    { title: "覆富木書其五" },
    { title: "覆富木書其四" },
    { title: "覆富木書其五" },
  ]);
  expect([...shared]).toEqual(["覆富木書其五"]);
  expect(sharedTitleNote("覆富木書其五", 5, shared)).toBe("（文白第五冊）");
  expect(sharedTitleNote("覆富木書其五", 6, shared)).toBe("（文白第六冊）");
  expect(sharedTitleNote("覆富木書其五", 7, shared)).toBe("（文白別冊）");
  expect(sharedTitleNote("覆富木書其四", 5, shared)).toBe("");
});
