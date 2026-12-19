import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import type { FrameId } from "~/orientation/basemap.generated";
import type { MapPoint, OrientationCard } from "~/orientation/build";

import { MapSvg } from "./MapSvg";
import { labelPosition } from "./mapMarks";

const MINOBU: MapPoint = {
  name: "身延",
  lonLat: [138.43, 35.38],
  scale: "point",
  role: "written",
  label: "身延",
  sub: "本篇在這裡執筆",
};

function render(frame: FrameId, points: MapPoint[]): string {
  const card: Extract<OrientationCard, { kind: "map" }> = {
    kind: "map",
    title: points.length > 1 ? "在哪裡寫的・寄到哪裡" : "在哪裡寫的",
    frame,
    points,
    sendTo: [],
    sources: [],
  };
  return renderToStaticMarkup(createElement(MapSvg, { card }));
}

function provinceNames(svg: string): string[] {
  return [...svg.matchAll(/data-province="([^"]+)"/g)].map((m) => m[1]!);
}

describe("MapSvg", () => {
  test("draws the writing place, the arrow and the recipient's label", () => {
    const svg = render("minobu", [
      MINOBU,
      {
        name: "上野",
        lonLat: [138.58, 35.29],
        scale: "point",
        role: "sendTo",
        label: "寄到 南條時光",
        sub: "上野",
      },
    ]);
    expect(svg).toContain('aria-label="地圖：身延，寄到上野（南條時光）"');
    expect(svg).toContain("<polygon");
    expect(svg).toContain(">寄到 南條時光</text>");
    expect(svg).toContain(">本篇在這裡執筆</text>");
  });

  test("names the provinces that nothing covers", () => {
    expect(provinceNames(render("minobu", [MINOBU]))).toEqual(["甲斐", "駿河"]);
  });

  test("leaves out a province under a recipient's area", () => {
    const svg = render("minobu", [
      MINOBU,
      {
        name: "駿河國",
        lonLat: [138.4, 35.1],
        scale: "area",
        role: "sendTo",
        label: "寄到 某人",
        sub: "駿河國一帶",
      },
    ]);
    expect(provinceNames(svg)).toEqual(["甲斐"]);
    expect(svg).toContain(">駿河國一帶</text>");
  });

  test("leaves out a province a point already names", () => {
    const svg = render("kanto", [
      {
        name: "佐渡",
        lonLat: [138.4, 38.0],
        scale: "area",
        role: "written",
        label: "佐渡",
        sub: "本篇在這裡執筆",
      },
    ]);
    expect(provinceNames(svg)).not.toContain("佐渡");
    expect(provinceNames(svg)).toContain("越後");
  });

  test("leaves out a province an arrow crosses", () => {
    const svg = render("kanto", [
      {
        name: "安房國",
        lonLat: [140.0, 35.05],
        scale: "area",
        role: "written",
        label: "安房國",
        sub: "本篇在這裡執筆",
      },
      {
        name: "白井",
        lonLat: [140.06, 35.79],
        scale: "point",
        role: "sendTo",
        label: "寄到 秋元太郎兵衛尉",
        sub: "白井",
      },
    ]);
    expect(provinceNames(svg)).not.toContain("上總");
    expect(provinceNames(svg)).toContain("甲斐");
  });

  test("leaves out a province under the writing place's label", () => {
    const kamakura: MapPoint = {
      name: "鎌倉",
      lonLat: [139.55, 35.32],
      scale: "area",
      role: "written",
      label: "鎌倉",
      sub: "本篇在這裡執筆",
    };
    const names = provinceNames(render("kanto", [kamakura]));
    expect(names).toContain("甲斐");
    expect(names).toContain("武藏");
    expect(names.length).toBeLessThan(
      provinceNames(render("kanto", [{ ...kamakura, lonLat: [137.2, 37.8] }]))
        .length,
    );
  });
});

function placed(x: number, y: number, label: string, sub: string) {
  return {
    name: label,
    scale: "point" as const,
    emphasized: false,
    label,
    sub,
    x,
    y,
  };
}

describe("labelPosition", () => {
  const written = {
    ...placed(130, 90, "身延", "本篇在這裡執筆"),
    emphasized: true,
  };

  test("a short label away from the partner stays on that side", () => {
    expect(
      labelPosition(placed(190, 140, "寄到 南條時光", "上野"), written, 320),
    ).toMatchObject({
      anchor: "start",
      y: 140,
    });
  });

  test("a long label that would run off the right edge moves left", () => {
    const position = labelPosition(
      placed(200, 200, "寄到 松野六郎左衛門", "松野"),
      written,
      320,
    );
    expect(position.anchor).toBe("end");
  });

  test("a label pushed toward its partner moves away from it vertically", () => {
    const position = labelPosition(
      placed(228, 244, "寄到 高橋六郎兵衛", "賀島"),
      written,
      320,
    );
    expect(position.anchor).toBe("end");
    expect(position.y).toBeGreaterThan(244);
  });
});
