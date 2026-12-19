import type { FrameId } from "./basemap.generated";
import type { LonLat } from "./geo";

export type Landmark = {
  kind: "province" | "mountain" | "sea";
  name: string;
  lonLat: LonLat;
  frames: readonly FrameId[];
};

function province(
  name: string,
  lonLat: LonLat,
  frames: readonly FrameId[],
): Landmark {
  return { kind: "province", name, lonLat, frames };
}

const ALL: readonly FrameId[] = ["minobu", "fuji", "kanto", "wide"];

const LANDMARKS: readonly Landmark[] = [
  province("甲斐", [138.55, 35.58], ALL),
  province("駿河", [138.28, 35.06], ALL),
  {
    kind: "mountain",
    name: "富士山",
    lonLat: [138.73, 35.36],
    frames: ["minobu"],
  },
  { kind: "sea", name: "駿河灣", lonLat: [138.72, 35.03], frames: ["minobu"] },
  province("相模", [139.15, 35.42], ["fuji", "kanto"]),
  province("伊豆", [138.96, 34.88], ["fuji", "kanto"]),
  province("佐渡", [137.9, 38.05], ["kanto", "wide"]),
  province("越後", [139.05, 37.2], ["kanto", "wide"]),
  province("信濃", [138.05, 36.15], ["kanto", "wide"]),
  province("下野", [139.8, 36.62], ["kanto"]),
  province("常陸", [140.3, 36.4], ["kanto", "wide"]),
  province("武藏", [139.45, 35.92], ["kanto", "wide"]),
  province("下總", [140.2, 35.85], ["kanto", "wide"]),
  province("上總", [140.22, 35.4], ["kanto"]),
  province("安房", [139.95, 35.03], ["kanto", "wide"]),
  province("遠江", [137.85, 34.86], ["kanto", "wide"]),
  province("山城", [135.75, 35.08], ["wide"]),
];

export function landmarksOf(frame: FrameId): Landmark[] {
  return LANDMARKS.filter((landmark) => landmark.frames.includes(frame));
}
