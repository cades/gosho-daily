import { describe, expect, test } from "vitest";

import { FRAMES } from "./basemap.generated";
import { contains } from "./geo";
import { landmarksOf } from "./landmarks";

describe("landmarksOf", () => {
  test("the Minobu frame names Mount Fuji, Suruga Bay, Kai and Suruga", () => {
    expect(landmarksOf("minobu").map((l) => [l.kind, l.name])).toEqual([
      ["province", "甲斐"],
      ["province", "駿河"],
      ["mountain", "富士山"],
      ["sea", "駿河灣"],
    ]);
  });

  test("larger frames name only old provinces", () => {
    for (const id of ["fuji", "kanto", "wide"] as const) {
      expect(landmarksOf(id).length).toBeGreaterThan(0);
      expect(landmarksOf(id).every((l) => l.kind === "province")).toBe(true);
    }
  });

  test("the Kanto frame names the provinces of the Daishonin's life", () => {
    const names = landmarksOf("kanto").map((l) => l.name);
    for (const name of ["安房", "相模", "武藏", "下總", "甲斐", "駿河", "佐渡"])
      expect(names).toContain(name);
  });

  test("the province 上野 is left out, so it is not read as the village 上野", () => {
    for (const frame of FRAMES)
      expect(landmarksOf(frame.id).map((l) => l.name)).not.toContain("上野");
  });

  test("every landmark sits inside its frame", () => {
    for (const frame of FRAMES)
      for (const landmark of landmarksOf(frame.id))
        expect(contains(frame, landmark.lonLat)).toBe(true);
  });
});
