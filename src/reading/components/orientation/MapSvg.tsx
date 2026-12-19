import { FRAMES } from "~/orientation/basemap.generated";
import type { MapPoint, OrientationCard } from "~/orientation/build";

import { BaseMap } from "./BaseMap";
import {
  MarkLabel,
  Marker,
  labelPosition,
  markBoxes,
  placeOnMap,
  reach,
  round,
} from "./mapMarks";
import type { Box, MapMark } from "./mapMarks";

type MapCardData = Extract<OrientationCard, { kind: "map" }>;
type Placed = MapPoint & MapMark;

function Arrow({ from, to }: { from: MapMark; to: MapMark }) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const ux = (to.x - from.x) / length;
  const uy = (to.y - from.y) / length;
  const start = reach(from);
  const tipX = to.x - ux * reach(to);
  const tipY = to.y - uy * reach(to);
  const baseX = tipX - ux * 8;
  const baseY = tipY - uy * 8;
  return (
    <g className="fill-foreground stroke-foreground">
      <line
        x1={round(from.x + ux * start)}
        y1={round(from.y + uy * start)}
        x2={round(baseX)}
        y2={round(baseY)}
        strokeWidth={1.6}
      />
      <polygon
        points={[
          [tipX, tipY],
          [baseX - uy * 4, baseY + ux * 4],
          [baseX + uy * 4, baseY - ux * 4],
        ]
          .map(([x, y]) => `${round(x!)},${round(y!)}`)
          .join(" ")}
        strokeWidth={0}
      />
    </g>
  );
}

function arrowBoxes(from: MapMark, to: MapMark): Box[] {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 4);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const x = from.x + ((to.x - from.x) * i) / steps;
    const y = from.y + ((to.y - from.y) * i) / steps;
    return [x - 1, y - 1, x + 1, y + 1] as const;
  });
}

function describe(points: Placed[]): string {
  const written = points.find((p) => p.role === "written");
  const parts = [`地圖：${written?.name ?? ""}`];
  const sendTo = points.filter((p) => p.role === "sendTo");
  if (sendTo.length > 0)
    parts.push(
      `寄到${sendTo.map((p) => `${p.sub}（${p.label.replace(/^寄到 /, "")}）`).join("、")}`,
    );
  return parts.join("，");
}

export function MapSvg({ card }: { card: MapCardData }) {
  const frame = FRAMES.find((f) => f.id === card.frame) ?? FRAMES[0]!;
  const points: Placed[] = card.points.map((point) => ({
    ...point,
    ...placeOnMap(frame, point.lonLat),
    emphasized: point.role === "written",
  }));
  const written = points.find((p) => p.role === "written");
  const sendTo = points.filter((p) => p.role === "sendTo");
  const labels = points.map((point) => ({
    point,
    placement: labelPosition(
      point,
      point.role === "written" ? sendTo[0] : written,
      frame.width,
    ),
  }));
  return (
    <BaseMap
      frame={frame}
      marks={points}
      taken={[
        ...labels.flatMap(({ point, placement }) =>
          markBoxes(point, placement),
        ),
        ...(written ? sendTo.flatMap((p) => arrowBoxes(written, p)) : []),
      ]}
      label={describe(points)}
    >
      {written &&
        sendTo.map((p) => (
          <Arrow key={`arrow-${p.name}`} from={written} to={p} />
        ))}
      {points.map((p) => (
        <Marker key={`marker-${p.name}`} point={p} />
      ))}
      {labels.map(({ point, placement }) => (
        <MarkLabel
          key={`label-${point.name}`}
          point={point}
          placement={placement}
        />
      ))}
    </BaseMap>
  );
}
