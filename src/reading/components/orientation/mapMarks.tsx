import { JAPAN_INSET } from "~/orientation/basemap.generated";
import type { Frame } from "~/orientation/basemap.generated";
import { project } from "~/orientation/geo";
import type { LonLat } from "~/orientation/geo";

export type MapMark = {
  name: string;
  scale: "point" | "area";
  label: string;
  sub: string;
  emphasized: boolean;
  x: number;
  y: number;
};
type LabelPlacement = { x: number; y: number; anchor: "start" | "end" };
export type Box = readonly [
  left: number,
  top: number,
  right: number,
  bottom: number,
];

const AREA_RADIUS = 18;
const POINT_RADIUS = 4.5;
const EMPHASIS_HALO = 8.5;
const LABEL_FONT = 13;
const SUB_FONT = 10.5;
const LABEL_LIFT = 22;
export const INSET_SCALE = 0.5;
export const INSET_OFFSET = 6;
const INSET_EDGE = INSET_OFFSET + JAPAN_INSET.width * INSET_SCALE + 6;
export const LAND_HALO =
  "[paint-order:stroke] stroke-map-land [stroke-width:3px] [stroke-linejoin:round]";

export function round(n: number): number {
  return Math.round(n * 100) / 100;
}

export function placeOnMap(
  frame: Frame,
  lonLat: LonLat,
): Pick<MapMark, "x" | "y"> {
  const [x, y] = project(frame, lonLat);
  return { x: round(x), y: round(y) };
}

export function reach(point: MapMark): number {
  return point.scale === "area" ? AREA_RADIUS : POINT_RADIUS + 3;
}

export function Marker({ point }: { point: MapMark }) {
  if (point.scale === "area")
    return (
      <circle
        cx={point.x}
        cy={point.y}
        r={AREA_RADIUS}
        className={
          point.emphasized
            ? "fill-accent/15 stroke-accent"
            : "fill-foreground/10 stroke-foreground/50"
        }
        strokeWidth={1.2}
        strokeDasharray="3 2"
      />
    );
  if (point.emphasized)
    return (
      <g>
        <circle
          cx={point.x}
          cy={point.y}
          r={EMPHASIS_HALO}
          className="fill-accent/25"
        />
        <circle
          cx={point.x}
          cy={point.y}
          r={5}
          className="fill-accent stroke-card"
          strokeWidth={1.5}
        />
      </g>
    );
  return (
    <circle
      cx={point.x}
      cy={point.y}
      r={POINT_RADIUS}
      className="fill-foreground stroke-card"
      strokeWidth={1.2}
    />
  );
}

function labelWidth(point: MapMark): number {
  return Math.max(
    [...point.label].length * LABEL_FONT,
    [...point.sub].length * SUB_FONT,
  );
}

export function labelPosition(
  point: MapMark,
  partner: MapMark | undefined,
  width: number,
): LabelPlacement {
  const dx = point.scale === "area" ? AREA_RADIUS * 0.6 : 9;
  const right = { x: point.x + dx, y: point.y, anchor: "start" as const };
  const left = { x: point.x - dx, y: point.y, anchor: "end" as const };
  const room = dx + labelWidth(point);
  const fitsRight = point.x + room <= width;
  const besideInset = point.y - LABEL_LIFT < INSET_EDGE;
  const fitsLeft = point.x - room >= (besideInset ? INSET_EDGE : 0);
  const preferRight = !partner || point.x >= partner.x;
  if (preferRight && fitsRight) return right;
  if (!preferRight && fitsLeft) return left;
  const awayFromPartner = partner && partner.y < point.y ? 1 : -1;
  return {
    ...(fitsRight ? right : left),
    y: point.y + awayFromPartner * LABEL_LIFT,
  };
}

function markerBox(point: MapMark): Box {
  const radius =
    point.scale === "area"
      ? AREA_RADIUS
      : point.emphasized
        ? EMPHASIS_HALO
        : POINT_RADIUS;
  return [
    point.x - radius,
    point.y - radius,
    point.x + radius,
    point.y + radius,
  ];
}

function labelBox(point: MapMark, { x, y, anchor }: LabelPlacement): Box {
  const width = labelWidth(point);
  const left = anchor === "start" ? x : x - width;
  return [left, y - LABEL_FONT, left + width, y + 14 + SUB_FONT * 0.3];
}

export function markBoxes(point: MapMark, placement: LabelPlacement): Box[] {
  return [markerBox(point), labelBox(point, placement)];
}

export function MarkLabel({
  point,
  placement: { x, y, anchor },
}: {
  point: MapMark;
  placement: LabelPlacement;
}) {
  return (
    <g textAnchor={anchor}>
      <text
        x={x}
        y={y + 1}
        fontSize={LABEL_FONT}
        fontWeight={700}
        className={`${LAND_HALO} ${point.emphasized ? "fill-accent" : "fill-foreground"}`}
      >
        {point.label}
      </text>
      {point.sub && (
        <text
          x={x}
          y={y + 14}
          fontSize={SUB_FONT}
          className={`${LAND_HALO} fill-muted-foreground`}
        >
          {point.sub}
        </text>
      )}
    </g>
  );
}
