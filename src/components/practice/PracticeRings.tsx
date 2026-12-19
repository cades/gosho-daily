"use client";

import { useEffect, useState } from "react";

type RingKey = "xin" | "xing" | "xue";

export type RingFill = Record<RingKey, 0 | 1>;

const CENTER = 64;
const RING_WIDTH = 12;
const CAP_RADIUS = RING_WIDTH / 2;

const RINGS: {
  key: RingKey;
  name: string;
  radius: number;
  track: string;
  arc: string;
  cap: string;
}[] = [
  {
    key: "xin",
    name: "信",
    radius: 56,
    track: "stroke-ring-xin-track",
    arc: "stroke-ring-xin",
    cap: "fill-ring-xin",
  },
  {
    key: "xing",
    name: "行",
    radius: 41,
    track: "stroke-ring-xing-track",
    arc: "stroke-ring-xing",
    cap: "fill-ring-xing",
  },
  {
    key: "xue",
    name: "學",
    radius: 26,
    track: "stroke-ring-xue-track",
    arc: "stroke-ring-xue",
    cap: "fill-ring-xue",
  },
];

function clockwiseArrow(x: number, y: number): string {
  return [
    `M${x - 3.2} ${y} H${x + 3}`,
    `M${x + 0.6} ${y - 2.6} L${x + 3.2} ${y} L${x + 0.6} ${y + 2.6}`,
  ].join(" ");
}

function ringsLabel(fill: RingFill, xueBadge: string | null): string {
  const filled = RINGS.filter(({ key }) => fill[key] === 1).map(
    ({ key, name }) =>
      key === "xue" && xueBadge ? `${name} ${xueBadge}` : name,
  );
  return filled.length === 0
    ? "信、行、學三個圈"
    : `信、行、學三個圈，畫滿了：${filled.join("、")}`;
}

function useDrawnAfterFirstPaint(): boolean {
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setDrawn(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);
  return drawn;
}

export function PracticeRings({
  fill,
  xueBadge,
  size,
}: {
  fill: RingFill;
  xueBadge: string | null;
  size: number;
}) {
  const drawn = useDrawnAfterFirstPaint();
  return (
    <svg
      viewBox={`0 0 ${CENTER * 2} ${CENTER * 2}`}
      width={size}
      height={size}
      role="img"
      aria-label={ringsLabel(fill, xueBadge)}
      className="shrink-0"
    >
      {RINGS.map(({ key, radius, track, arc, cap }) => {
        const circumference = 2 * Math.PI * radius;
        const shown = drawn ? fill[key] : 0;
        return (
          <g key={key}>
            <circle
              cx={CENTER}
              cy={CENTER}
              r={radius}
              fill="none"
              strokeWidth={RING_WIDTH}
              className={track}
            />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={radius}
              fill="none"
              strokeWidth={RING_WIDTH}
              strokeLinecap="round"
              transform={`rotate(-90 ${CENTER} ${CENTER})`}
              style={{
                strokeDasharray: circumference,
                strokeDashoffset: circumference * (1 - shown),
              }}
              className={`${arc} transition-[stroke-dashoffset] duration-[600ms] motion-reduce:transition-none`}
            />
            <circle
              cx={CENTER}
              cy={CENTER - radius}
              r={CAP_RADIUS}
              className={cap}
            />
            <path
              d={clockwiseArrow(CENTER, CENTER - radius)}
              fill="none"
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stroke-background"
            />
          </g>
        );
      })}
    </svg>
  );
}
