import { FRAMES } from "./basemap.generated";
import type { Frame } from "./basemap.generated";

export type LonLat = readonly [number, number];

type Projection = Pick<Frame, "scale" | "translate">;

const RADIANS = Math.PI / 180;
const FRAME_MARGIN = 0.04;

export function project(
  frame: Projection,
  [lon, lat]: LonLat,
): [number, number] {
  const [tx, ty] = frame.translate;
  const lambda = lon * RADIANS;
  const phi = lat * RADIANS;
  return [
    frame.scale * lambda + tx,
    ty - frame.scale * Math.log(Math.tan(Math.PI / 4 + phi / 2)),
  ];
}

export function contains(frame: Pick<Frame, "extent">, [lon, lat]: LonLat) {
  const [lon0, lat0, lon1, lat1] = frame.extent;
  return lon >= lon0 && lon <= lon1 && lat >= lat0 && lat <= lat1;
}

function containsWithMargin(frame: Frame, [lon, lat]: LonLat): boolean {
  const [lon0, lat0, lon1, lat1] = frame.extent;
  const dLon = (lon1 - lon0) * FRAME_MARGIN;
  const dLat = (lat1 - lat0) * FRAME_MARGIN;
  return (
    lon >= lon0 + dLon &&
    lon <= lon1 - dLon &&
    lat >= lat0 + dLat &&
    lat <= lat1 - dLat
  );
}

export function isOnLargestFrame(lonLat: LonLat): boolean {
  return containsWithMargin(FRAMES.at(-1)!, lonLat);
}

export function chooseFrame(points: readonly LonLat[]): Frame {
  return (
    FRAMES.find((frame) => points.every((p) => containsWithMargin(frame, p))) ??
    FRAMES[FRAMES.length - 1]!
  );
}
