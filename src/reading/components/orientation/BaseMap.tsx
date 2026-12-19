import type { ReactNode } from "react";
import { JAPAN_INSET } from "~/orientation/basemap.generated";
import type { Frame, FrameId } from "~/orientation/basemap.generated";
import { project } from "~/orientation/geo";
import { landmarksOf } from "~/orientation/landmarks";
import type { Landmark } from "~/orientation/landmarks";

import {
  INSET_OFFSET,
  INSET_SCALE,
  LAND_HALO,
  placeOnMap,
  round,
} from "./mapMarks";
import type { Box, MapMark } from "./mapMarks";

type PlacedLandmark = Landmark & { x: number; y: number };

const PROVINCE_TYPE: Record<FrameId, { size: number; spacing: number }> = {
  minobu: { size: 22, spacing: 10 },
  fuji: { size: 17, spacing: 5 },
  kanto: { size: 14, spacing: 3 },
  wide: { size: 12, spacing: 2 },
};
const PROVINCE_CLEARANCE = 2;
const INSET_MIN_BOX = 12;

function provinceBox(frame: FrameId, { name, x, y }: PlacedLandmark): Box {
  const { size, spacing } = PROVINCE_TYPE[frame];
  const half = ([...name].length * (size + spacing)) / 2;
  return [x - half, y - size * 0.9, x + half, y + size * 0.15];
}

function overlaps(a: Box, b: Box): boolean {
  const pad = PROVINCE_CLEARANCE;
  return (
    a[0] - pad < b[2] &&
    b[0] - pad < a[2] &&
    a[1] - pad < b[3] &&
    b[1] - pad < a[3]
  );
}

function placeLandmarks(
  frame: Frame,
  marks: MapMark[],
  taken: Box[],
): PlacedLandmark[] {
  return landmarksOf(frame.id)
    .map((landmark) => ({
      ...landmark,
      ...placeOnMap(frame, landmark.lonLat),
    }))
    .filter(
      (landmark) =>
        landmark.kind !== "province" ||
        (!marks.some((mark) => mark.name.startsWith(landmark.name)) &&
          !taken.some((box) => overlaps(box, provinceBox(frame.id, landmark)))),
    );
}

function LandmarkMark({
  frame,
  landmark,
}: {
  frame: FrameId;
  landmark: PlacedLandmark;
}) {
  const { x, y } = landmark;
  if (landmark.kind === "province")
    return (
      <text
        x={x}
        y={y}
        fontSize={PROVINCE_TYPE[frame].size}
        letterSpacing={PROVINCE_TYPE[frame].spacing}
        textAnchor="middle"
        className="fill-muted-foreground font-serif"
        fillOpacity={0.45}
        data-province={landmark.name}
      >
        {landmark.name}
      </text>
    );
  if (landmark.kind === "sea")
    return (
      <text
        x={x}
        y={y}
        fontSize={11}
        textAnchor="middle"
        className="fill-muted-foreground italic [paint-order:stroke] stroke-map-sea [stroke-width:3px]"
      >
        {landmark.name}
      </text>
    );
  return (
    <g>
      <path
        d={`M${x},${round(y - 9)} L${round(x + 9)},${round(y + 6)} L${round(x - 9)},${round(y + 6)} Z`}
        className="fill-map-coast stroke-muted-foreground"
        strokeWidth={1}
      />
      <text
        x={x}
        y={round(y + 20)}
        fontSize={11}
        textAnchor="middle"
        className={`${LAND_HALO} fill-muted-foreground`}
      >
        {landmark.name}
      </text>
    </g>
  );
}

function Inset({ frame }: { frame: Frame }) {
  const [lon0, lat0, lon1, lat1] = frame.extent;
  const [left, top] = project(JAPAN_INSET, [lon0, lat1]);
  const [right, bottom] = project(JAPAN_INSET, [lon1, lat0]);
  const boxWidth = Math.max(INSET_MIN_BOX, right - left);
  const boxHeight = Math.max(INSET_MIN_BOX, bottom - top);
  const x0 = (left + right - boxWidth) / 2;
  const y0 = (top + bottom - boxHeight) / 2;
  return (
    <g
      transform={`translate(${INSET_OFFSET} ${INSET_OFFSET}) scale(${INSET_SCALE})`}
    >
      <rect
        width={JAPAN_INSET.width}
        height={JAPAN_INSET.height}
        rx={8}
        className="fill-map-sea stroke-map-coast"
        strokeWidth={2}
      />
      <path d={JAPAN_INSET.land} className="fill-map-land stroke-map-coast" />
      <rect
        x={round(x0)}
        y={round(y0)}
        width={round(boxWidth)}
        height={round(boxHeight)}
        className="fill-none stroke-accent"
        strokeWidth={3}
      />
    </g>
  );
}

export function BaseMap({
  frame,
  marks,
  taken,
  label,
  children,
}: {
  frame: Frame;
  marks: MapMark[];
  taken: Box[];
  label: string;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox={`0 0 ${frame.width} ${frame.height}`}
      role="img"
      aria-label={label}
      className="block h-auto w-full rounded-lg border border-border bg-map-sea"
    >
      <path
        d={frame.land}
        className="fill-map-land stroke-map-coast"
        strokeWidth={0.8}
        strokeLinejoin="round"
      />
      {placeLandmarks(frame, marks, taken).map((landmark) => (
        <LandmarkMark
          key={landmark.name}
          frame={frame.id}
          landmark={landmark}
        />
      ))}
      <Inset frame={frame} />
      {children}
    </svg>
  );
}
