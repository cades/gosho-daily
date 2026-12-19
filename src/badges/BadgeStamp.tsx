import {
  Library,
  LibraryBig,
  type LucideIcon,
  Mails,
  MountainSnow,
  Route,
  Sprout,
  Waves,
  Wheat,
} from "lucide-react";
import { type ComponentProps, useId } from "react";

import { type RouteIcon, type StampFace, stampRotation } from "./faces";

const ROUTE_ICONS: Record<RouteIcon, LucideIcon> = {
  Sprout,
  Waves,
  Wheat,
  Library,
  LibraryBig,
  MountainSnow,
  Mails,
  Route,
};

const INK: Record<StampFace["shape"], string> = {
  square: "text-ring-xue",
  circle: "text-ring-xue",
  octagon: "text-ring-xing",
  oval: "text-ring-xing",
  ticket: "text-ring-xin",
  triple: "text-ring-xin",
  fan: "text-ring-xing",
};

const TRIPLE_RINGS = [
  { r: 61, scale: 1, ink: "stroke-ring-xin" },
  { r: 54, scale: 0.8, ink: "stroke-ring-xing" },
  { r: 47.5, scale: 0.62, ink: "stroke-ring-xue" },
];

const OCTAGON_VERTICES: [number, number][] = [
  [-0.41, -1],
  [0.41, -1],
  [1, -0.41],
  [1, 0.41],
  [0.41, 1],
  [-0.41, 1],
  [-1, 0.41],
  [-1, -0.41],
];

function octagonPoints(radius: number) {
  return OCTAGON_VERTICES.map(
    ([x, y]) =>
      `${(70 + radius * x).toFixed(1)},${(70 + radius * y).toFixed(1)}`,
  ).join(" ");
}

function notchedRect(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: number,
) {
  return (
    `M${x0 + r},${y0} H${x1 - r} A${r},${r} 0 0 0 ${x1},${y0 + r} V${y1 - r} ` +
    `A${r},${r} 0 0 0 ${x1 - r},${y1} H${x0 + r} A${r},${r} 0 0 0 ${x0},${y1 - r} ` +
    `V${y0 + r} A${r},${r} 0 0 0 ${x0 + r},${y0} Z`
  );
}

function fanPoint(radius: number, degrees: number, side: -1 | 1) {
  const angle = (degrees * Math.PI) / 180;
  const x = 70 + side * radius * Math.sin(angle);
  const y = 120 - radius * Math.cos(angle);
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}

function fanOutline(outer: number, inner: number, degrees: number) {
  return (
    `M${fanPoint(outer, degrees, -1)} A${outer},${outer} 0 0 1 ${fanPoint(outer, degrees, 1)} ` +
    `L${fanPoint(inner, degrees, 1)} A${inner},${inner} 0 0 0 ${fanPoint(inner, degrees, -1)} Z`
  );
}

function fanArc(radius: number) {
  return `M${fanPoint(radius, 50, -1)} A${radius},${radius} 0 0 1 ${fanPoint(radius, 50, 1)}`;
}

const OCTAGON = { outer: octagonPoints(60), inner: octagonPoints(50) };
const TICKET = {
  outer: notchedRect(5, 25, 135, 115, 11),
  inner: notchedRect(11, 31, 129, 109, 7),
};
const FAN = {
  outer: fanOutline(84, 26, 52),
  inner: fanOutline(77, 32, 48),
  titleArc: fanArc(50),
  headerArc: fanArc(67),
  dateArc: fanArc(36),
};

const ARC_FRAMES = {
  circle: {
    top: "M24 70a46 46 0 0 1 92 0",
    bottom: "M23 72a47 47 0 0 0 94 0",
    header: { fontSize: 12.5, letterSpacing: 2 },
    date: { fontSize: 10, letterSpacing: 1 },
  },
  oval: {
    top: "M29.5 70a40.5 52 0 0 1 81 0",
    bottom: "M29 72a41 51.5 0 0 0 82 0",
    header: { fontSize: 9.5, letterSpacing: 1.2 },
    date: { fontSize: 8.5, letterSpacing: 0.6 },
  },
};

const LINE_FRAMES = {
  square: {
    headerY: 36,
    dateY: 113,
    header: { fontSize: 11.5, letterSpacing: 2 },
    date: { fontSize: 10, letterSpacing: 1 },
  },
  octagon: {
    headerY: 46,
    dateY: 105,
    header: { fontSize: 10, letterSpacing: 1 },
    date: { fontSize: 9.5, letterSpacing: 1 },
  },
  triple: {
    headerY: 50,
    dateY: 101,
    header: { fontSize: 8.5, letterSpacing: 1 },
    date: { fontSize: 8.5, letterSpacing: 0.6 },
  },
};

const HEADER = "御書每日研讀";
const SERIF = "font-serif font-bold";

type Line = { width: number; dash?: string };
const STAMPED: Line = { width: 3.6 };
const PENDING: Line = { width: 2, dash: "4 5" };

function stroke(line: Line, scale = 1) {
  return {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: line.width * scale,
    strokeDasharray: line.dash,
    strokeLinejoin: "round" as const,
  };
}

const length = (text: string) => [...text].length;

function Serif(props: ComponentProps<"text">) {
  return (
    <text
      x="70"
      textAnchor="middle"
      fill="currentColor"
      className={SERIF}
      {...props}
    />
  );
}

function Plain(props: ComponentProps<"text">) {
  return <text x="70" textAnchor="middle" fill="currentColor" {...props} />;
}

function ArcText({
  pathId,
  serif,
  belowPath,
  children,
  ...props
}: ComponentProps<"text"> & {
  pathId: string;
  serif?: boolean;
  belowPath?: boolean;
}) {
  return (
    <text fill="currentColor" className={serif ? SERIF : undefined} {...props}>
      <textPath
        href={`#${pathId}`}
        startOffset="50%"
        textAnchor="middle"
        dominantBaseline={belowPath ? "hanging" : undefined}
      >
        {children}
      </textPath>
    </text>
  );
}

function ArcFrameText({
  frame,
  date,
  uid,
}: {
  frame: (typeof ARC_FRAMES)[keyof typeof ARC_FRAMES];
  date: string;
  uid: string;
}) {
  return (
    <>
      <defs>
        <path id={`top${uid}`} d={frame.top} fill="none" />
        <path id={`bottom${uid}`} d={frame.bottom} fill="none" />
      </defs>
      <ArcText pathId={`top${uid}`} serif {...frame.header}>
        {HEADER}
      </ArcText>
      <ArcText pathId={`bottom${uid}`} belowPath {...frame.date}>
        {date}
      </ArcText>
    </>
  );
}

function LineFrameText({
  frame,
  date,
}: {
  frame: (typeof LINE_FRAMES)[keyof typeof LINE_FRAMES];
  date: string;
}) {
  return (
    <>
      <Serif y={frame.headerY} {...frame.header}>
        {HEADER}
      </Serif>
      <Plain y={frame.dateY} {...frame.date}>
        {date}
      </Plain>
    </>
  );
}

function BigText({
  text,
  limit,
  shift = 0,
}: {
  text: string;
  limit: number;
  shift?: number;
}) {
  const size = Math.min(26, limit / length(text));
  return (
    <Serif y={70 + size * 0.36 + shift} fontSize={size}>
      {text}
    </Serif>
  );
}

function CountText({ number, unit }: { number: string; unit: string }) {
  return (
    <>
      <Serif y={78} fontSize={34}>
        {number}
      </Serif>
      <Serif y={97} fontSize={12} letterSpacing={1}>
        {unit}
      </Serif>
    </>
  );
}

function VerticalText({ columns }: { columns: string[] }) {
  const rows = Math.max(...columns.map(length));
  const size =
    columns.length === 1 ? Math.min(22, 78 / rows) : Math.min(19, 80 / rows);
  const gap = size * 0.25;
  const width = columns.length * size + (columns.length - 1) * gap;
  const top = 70 - (rows * size) / 2;
  return columns.flatMap((column, i) =>
    [...column].map((char, j) => (
      <Serif
        key={`${i}-${j}`}
        x={70 + width / 2 - size / 2 - i * (size + gap)}
        y={top + (j + 0.5) * size}
        dominantBaseline="central"
        fontSize={size}
      >
        {char}
      </Serif>
    )),
  );
}

function TicketTitle({ lines }: { lines: string[] }) {
  const perLine = length(lines[0] ?? "");
  const size = Math.min(lines.length === 1 ? 26 : 15, 90 / perLine);
  const lineHeight = size * 1.18;
  const top = 70 - (lineHeight * (lines.length - 1)) / 2;
  return lines.map((line, i) => (
    <Serif
      key={i}
      y={top + i * lineHeight}
      dominantBaseline="central"
      fontSize={size}
      letterSpacing={size * 0.06}
    >
      {line}
    </Serif>
  ));
}

function Face({
  face,
  line,
  date,
  uid,
}: {
  face: StampFace;
  line: Line;
  date: string | null;
  uid: string;
}) {
  const thin = stroke(line, 1 / 3);
  switch (face.shape) {
    case "circle":
      return (
        <>
          <circle cx="70" cy="70" r="60" {...stroke(line)} />
          <circle cx="70" cy="70" r="41" {...thin} />
          {date && (
            <ArcFrameText frame={ARC_FRAMES.circle} date={date} uid={uid} />
          )}
          {"text" in face ? (
            <BigText text={face.text} limit={74} />
          ) : (
            <CountText number={face.number} unit={face.unit} />
          )}
        </>
      );
    case "square":
      return (
        <>
          <rect
            x="10"
            y="10"
            width="120"
            height="120"
            rx="16"
            {...stroke(line)}
          />
          <rect x="19" y="19" width="102" height="102" rx="10" {...thin} />
          {date && <LineFrameText frame={LINE_FRAMES.square} date={date} />}
          <BigText text={face.text} limit={92} shift={2} />
        </>
      );
    case "octagon": {
      const Icon = ROUTE_ICONS[face.icon];
      return (
        <>
          <polygon points={OCTAGON.outer} {...stroke(line)} />
          <polygon points={OCTAGON.inner} {...thin} />
          {date && <LineFrameText frame={LINE_FRAMES.octagon} date={date} />}
          <Icon
            x={60}
            y={51}
            width={20}
            height={20}
            strokeWidth={(2.4 * 24) / 20}
          />
          <Serif y={92} fontSize={Math.min(17, 76 / length(face.text))}>
            {face.text}
          </Serif>
        </>
      );
    }
    case "oval":
      return (
        <>
          <ellipse cx="70" cy="70" rx="50" ry="64" {...stroke(line)} />
          <ellipse cx="70" cy="70" rx="36" ry="47" {...thin} />
          {date && (
            <ArcFrameText frame={ARC_FRAMES.oval} date={date} uid={uid} />
          )}
          <VerticalText columns={face.columns} />
        </>
      );
    case "triple":
      return (
        <>
          {TRIPLE_RINGS.map(({ r, scale, ink }) => (
            <circle
              key={r}
              cx="70"
              cy="70"
              r={r}
              {...stroke(line, scale)}
              className={date ? ink : undefined}
            />
          ))}
          {date && <LineFrameText frame={LINE_FRAMES.triple} date={date} />}
          <BigText text={face.text} limit={76} />
        </>
      );
    case "ticket":
      return (
        <>
          <path d={TICKET.outer} {...stroke(line)} />
          <path d={TICKET.inner} {...thin} />
          {date && (
            <>
              <Serif y={42} fontSize={9} letterSpacing={2}>
                {HEADER}
              </Serif>
              {[47, 93].map((y) => (
                <line
                  key={y}
                  x1="19"
                  y1={y}
                  x2="121"
                  y2={y}
                  stroke="currentColor"
                  strokeWidth={0.9}
                />
              ))}
              <Serif x={21} y={104} fontSize={9} textAnchor="start">
                {`全 ${face.parts} 段`}
              </Serif>
              <Plain
                x={119}
                y={104}
                fontSize={8.5}
                letterSpacing={0.5}
                textAnchor="end"
              >
                {date}
              </Plain>
            </>
          )}
          <TicketTitle lines={face.lines} />
        </>
      );
    case "fan":
      return (
        <>
          <path d={FAN.outer} {...stroke(line)} strokeLinecap="round" />
          <path d={FAN.inner} {...thin} strokeLinecap="round" />
          <g className={date ? "text-ring-xin" : undefined}>
            <defs>
              <path id={`title${uid}`} d={FAN.titleArc} />
              <path id={`top${uid}`} d={FAN.headerArc} />
              <path id={`bottom${uid}`} d={FAN.dateArc} />
            </defs>
            <ArcText
              pathId={`title${uid}`}
              serif
              fontSize={15.5}
              letterSpacing={3}
            >
              全部讀完
            </ArcText>
            {date && (
              <>
                <ArcText
                  pathId={`top${uid}`}
                  serif
                  fontSize={8}
                  letterSpacing={1.5}
                >
                  {HEADER}
                </ArcText>
                <ArcText
                  pathId={`bottom${uid}`}
                  fontSize={8}
                  letterSpacing={0.6}
                >
                  {date}
                </ArcText>
              </>
            )}
          </g>
        </>
      );
  }
}

function InkFilter({ id }: { id: string }) {
  return (
    <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.55"
        numOctaves="2"
        seed="3"
        result="n"
      />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="1.1" result="d" />
      <feColorMatrix
        in="n"
        type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -0.7 0 0 0 1.32"
        result="s"
      />
      <feComposite in="d" in2="s" operator="in" />
    </filter>
  );
}

export function BadgeStamp({
  id,
  face,
  date,
  size,
  className,
}: {
  id: string;
  face: StampFace;
  date: string | null;
  size: number;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const filterId = `ink${uid}`;
  const ink = date === null ? "text-muted-foreground" : INK[face.shape];

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 140 140"
      width={size}
      height={size}
      className={`${ink} ${className ?? ""}`}
      style={{ transform: `rotate(${stampRotation(id)}deg)` }}
    >
      {date === null ? (
        <g opacity="0.42">
          <Face face={face} line={PENDING} date={null} uid={uid} />
        </g>
      ) : (
        <>
          <defs>
            <InkFilter id={filterId} />
          </defs>
          <g
            filter={`url(#${filterId})`}
            opacity={face.shape === "fan" ? 0.94 : 0.92}
          >
            <Face face={face} line={STAMPED} date={date} uid={uid} />
          </g>
        </>
      )}
    </svg>
  );
}
