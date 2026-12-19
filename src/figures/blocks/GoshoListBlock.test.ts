import { describe, expect, test } from "vitest";

import type { FigureBlockOf } from "~/gosho-db/content";

import { readAloud, renderBlock } from "./renderBlock";

describe("a gosho list by place", () => {
  const item = (goshoId: string, sortDate: string, current = false) => ({
    goshoId,
    title: `第${goshoId}篇`,
    written: {
      text: "",
      sortDate,
      precision: "day" as const,
      leapMonth: false,
    },
    recipient: "富木常忍",
    volume: 1,
    firstPage: 1,
    current,
    note: null,
    sources: [],
  });
  const later = ["1272-05-05", "1273-04-25", "1273-05-01", "1274-01-14"];
  const list: FigureBlockOf<"gosho_list"> = {
    type: "gosho_list",
    heading: null,
    partial: false,
    items: [
      item("027", "1271-10-22"),
      item("028", "1271-11-23"),
      item("032", "1272-03-20", true),
      item("224", "1272-04-10"),
      ...later.map((date, index) => item(`30${index}`, date)),
    ],
    byPlace: {
      groups: [
        {
          label: "越後國寺泊",
          from: null,
          to: null,
          goshoIds: ["027"],
          sources: [],
        },
        {
          label: "塚原三昧堂",
          from: "1271-11-01",
          to: "1272-04",
          goshoIds: ["028", "032"],
          sources: [],
        },
        {
          label: "一谷",
          from: "1272-04",
          to: "1274-03",
          goshoIds: ["224", "300", "301", "302", "303"],
          sources: [],
        },
      ],
    },
  };

  test("names each place with its period above its letters", () => {
    const text = readAloud(list);
    expect(text).toContain("越後國寺泊1271.10.22〈第027篇〉");
    expect(text).toContain("塚原三昧堂1271 年 11 月～1272 年 4 月1271.11.23");
    expect(text).toContain("一谷1272 年 4 月～1274 年 3 月1272.4.10");
  });

  test("leaves the rest to the sheet and keeps this gosho on the card", () => {
    const text = readAloud(list);
    expect(text).toContain("〈第032篇〉本篇");
    expect(text).toContain("〈第301篇〉");
    expect(text).not.toContain("〈第302篇〉");
    expect(text).toContain("還有 2 篇");
  });

  test("does not say the letters were written in those places", () => {
    expect(renderBlock(list)).not.toMatch(/執筆|寫的/);
  });

  test("a list without places keeps its line of years", () => {
    const text = renderBlock({ ...list, byPlace: null });
    expect(text).toContain("1271 年");
    expect(text).not.toContain("塚原");
  });
});

describe("a list of gosho written on one day", () => {
  const item = (goshoId: string, title: string, recipient: string) => ({
    goshoId,
    title,
    written: {
      text: "",
      sortDate: "1268-10-11",
      precision: "day" as const,
      leapMonth: false,
    },
    recipient,
    volume: 1,
    firstPage: 1,
    current: false,
    note: null,
    sources: [],
  });
  const list: FigureBlockOf<"gosho_list"> = {
    type: "gosho_list",
    heading: null,
    partial: false,
    items: [
      item("194", "致北條時宗書", "北條時宗"),
      item("199", "安國論奧書", "道隆"),
    ],
    byPlace: null,
  };

  test("says the day once above the list", () => {
    const text = readAloud(list);
    expect(text).toMatch(/1268 年 10 月 11 日.*〈致北條時宗書〉/);
    expect(text).not.toContain("1268.10.11");
  });

  test("names only the recipients the titles do not name", () => {
    expect(readAloud(list)).toContain("〈致北條時宗書〉〈安國論奧書〉給道隆");
  });

  test("keeps a title on one line by moving the recipient below it", () => {
    const placeOf = (title: string) =>
      /data-recipient="(\w+)"/.exec(
        renderBlock({ ...list, items: [item("201", title, "壽福寺")] }),
      )![1];
    expect(placeOf("短篇名")).toBe("beside");
    expect(placeOf("覆富木大人書（止觀第五事）")).toBe("below");
  });

  test("keeps a date in a leap month on one line", () => {
    const html = renderBlock({
      ...list,
      items: [
        {
          ...item("043", "顯佛未來記", ""),
          written: {
            text: "",
            sortDate: "1273-05-11",
            precision: "day",
            leapMonth: true,
          },
        },
      ],
    });
    expect(html).toMatch(/whitespace-nowrap[^>]*>1273\.閏5\.11</);
  });

  test("keeps a date on every row when one day differs", () => {
    const [first, second] = list.items;
    const text = readAloud({
      ...list,
      items: [
        first!,
        { ...second!, written: { ...second!.written, sortDate: "1268-10-12" } },
      ],
    });
    expect(text).toContain("1268.10.11〈致北條時宗書〉");
    expect(text).toContain("1268.10.12〈安國論奧書〉");
    expect(text).not.toContain("1268 年 10 月 11 日");
  });
});
