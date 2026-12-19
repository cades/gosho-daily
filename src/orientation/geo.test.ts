import { describe, expect, test } from "vitest";

import { FRAMES, JAPAN_INSET, SAMPLES } from "./basemap.generated";
import { chooseFrame, contains, isOnLargestFrame, project } from "./geo";

describe("project", () => {
  test("matches d3 for every sample", () => {
    expect(SAMPLES.length).toBeGreaterThanOrEqual(6);
    for (const s of SAMPLES) {
      const [x, y] = project(FRAMES.find((f) => f.id === s.frame)!, s.lonLat);
      expect(Math.abs(x - s.xy[0])).toBeLessThan(0.5);
      expect(Math.abs(y - s.xy[1])).toBeLessThan(0.5);
    }
  });

  test("puts the extent's south-west corner at the bottom-left of the frame", () => {
    for (const f of FRAMES) {
      const [x, y] = project(f, [f.extent[0], f.extent[1]]);
      expect(x).toBeCloseTo(0, 0);
      expect(y).toBeCloseTo(f.height, 0);
    }
  });

  test("places the inset's corners inside its square", () => {
    const [x0, y0] = project(JAPAN_INSET, [
      JAPAN_INSET.extent[0],
      JAPAN_INSET.extent[1],
    ]);
    const [x1, y1] = project(JAPAN_INSET, [
      JAPAN_INSET.extent[2],
      JAPAN_INSET.extent[3],
    ]);
    for (const v of [x0, y0, x1, y1]) {
      expect(v).toBeGreaterThanOrEqual(-0.5);
      expect(v).toBeLessThanOrEqual(120.5);
    }
  });
});

describe("chooseFrame", () => {
  test("picks minobu for Minobu and Ueno", () => {
    expect(
      chooseFrame([
        [138.43, 35.38],
        [138.58, 35.29],
      ]).id,
    ).toBe("minobu");
  });

  test("picks fuji for Echi and Tatsunokuchi", () => {
    expect(
      chooseFrame([
        [139.36, 35.47],
        [139.49, 35.31],
      ]).id,
    ).toBe("fuji");
  });

  test("keeps Minobu and Ueno at least 40px apart", () => {
    const frame = chooseFrame([
      [138.43, 35.38],
      [138.58, 35.29],
    ]);
    const [ax, ay] = project(frame, [138.43, 35.38]);
    const [bx, by] = project(frame, [138.58, 35.29]);
    expect(Math.hypot(ax - bx, ay - by)).toBeGreaterThanOrEqual(40);
  });

  test("picks kanto for Ichinosawa and Echi", () => {
    expect(
      chooseFrame([
        [138.36, 38.04],
        [139.36, 35.47],
      ]).id,
    ).toBe("kanto");
  });

  test("picks wide for Kyoto", () => {
    expect(chooseFrame([[135.77, 35.01]]).id).toBe("wide");
  });

  test("falls back to wide when nothing contains the points", () => {
    expect(chooseFrame([[130.4, 33.6]]).id).toBe("wide");
  });

  test("does not pick a frame whose edge the point sits on", () => {
    expect(chooseFrame([[137.82, 35.3]]).id).not.toBe("fuji");
  });
});

describe("contains", () => {
  test("is true inside the extent and false outside", () => {
    const kanto = FRAMES.find((f) => f.id === "kanto")!;
    expect(contains(kanto, [138.36, 38.04])).toBe(true);
    expect(contains(kanto, [135.77, 35.01])).toBe(false);
  });
});

describe("land paths", () => {
  test("exclude the Eurasian mainland", () => {
    for (const f of FRAMES) {
      expect(f.land.startsWith(`M0,0L${f.width},0`)).toBe(false);
      expect(f.land.length).toBeGreaterThan(100);
    }
  });
});

describe("isOnLargestFrame", () => {
  test.each([
    ["京都", [135.77, 35.01], true],
    ["佐渡", [138.4, 38.0], true],
    ["壹岐", [129.7, 33.8], false],
    ["the very edge", [134.6, 35.0], false],
  ] as const)("%s -> %s", (_, lonLat, expected) => {
    expect(isOnLargestFrame(lonLat)).toBe(expected);
  });
});
