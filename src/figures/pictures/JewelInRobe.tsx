import type { ReactNode } from "react";

import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";
import { CommonerHead, HEAD_OUTLINES } from "./Commoner";
import { Gleam } from "./WornGoldBag";

type Point = [number, number];

const [FACE, HAIR, TOPKNOT] = HEAD_OUTLINES;

function Jewel({ at: [x, y] }: { at: Point }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Oval color="paper" at={[0, 0]} size={[9.5, 9.5]} />
      <Shape
        color="straw"
        stroke="none"
        d="M6.5 -5.5C10 1 6 8.6 -1 8.6C-4 8.6 -6 7.5 -7 5.5C0 6 6 2 6.5 -5.5Z"
      />
    </g>
  );
}

function Patch({ at: [x, y], turn }: { at: Point; turn: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <Shape color="persimmon" d="M-6 -6H6V6H-6Z" />
      <Line d="M-2.5 -8.5V-3.5M2.5 8.5V3.5M-8.5 2H-3.5M8.5 -2H3.5" />
    </g>
  );
}

function SleepingHead() {
  return (
    <g transform="translate(2 111) rotate(-84) scale(.8)" strokeWidth={2.2}>
      <Shape color="straw" d={FACE} />
      <Shape color="soot" d={TOPKNOT} />
      <Shape color="soot" d={HAIR} />
      <Cord color="persimmon" width={3} d="M24.5 14.5L33.5 12" />
      <Oval color="straw" at={[35.5, 39]} size={[3.6, 4.8]} />
      <Dots color="persimmon" at={[[46, 43]]} r={4} />
      <Line d="M50 32C47 33 46 36 47 38.5M49.5 47.5H53" />
    </g>
  );
}

function FriendsHand() {
  return (
    <>
      <Shape
        color="straw"
        d="M100 5C90 4 80 8 73 15C66 22 60 31 57 40C56 45 62 47 65 43L73 32C75 36 75 41 74 46C73 51 79 53 81 48C84 42 87 37 89 32C96 33 103 30 108 26Z"
      />
      <Line d="M73 32C75 29 78 27 81 26M89 32C91 29 91 27 90 24" />
      <Shape color="leaf" d="M96 2L116 4V36L101 32C103 22 101 11 96 2Z" />
      <Line d="M103 3C107 13 108 23 107 33.5" />
    </>
  );
}

function SakeFlask() {
  return (
    <>
      <Oval color="indigo" at={[19, 110]} size={[14, 3.2]} />
      <Shape
        color="persimmon"
        d="M24 103L34 105C38 98 52 96 58 102C61 106 60 112 56 114H38C35 113 34 111 33 110L23 110C21 109 21 104 24 103Z"
      />
      <Line d="M50 99C53 103 53 109 51 114" />
    </>
  );
}

function DrunkMan() {
  return (
    <>
      <Shape color="earth" d="M12 88H108L118 116H2Z" />
      <Shape
        color="earth"
        d="M94 60C99 56 106 58 107 64L110 91H114C118 92 118 99 114 99H99L96 76Z"
      />
      <Shape color="paper" d="M50 70C54 58 78 55 86 66L80 80H54Z" />
      <Jewel at={[68, 56]} />
      <FriendsHand />
      <Gleam at={[45, 54]} />
      <Gleam at={[92, 50]} />
      <Shape
        color="indigo"
        d="M42 82C43 74 47 69 52 66C56 73 66 75 73 71C78 69 80 64 82 60C87 62 88 67 87 73L94 60C100 56 106 60 105 67C104 78 98 92 90 99H46C42 95 41 88 42 82Z"
      />
      <Line d="M87 73C86 78 84 82 81 84" />
      <Patch at={[92, 83]} turn={18} />
      <SleepingHead />
      <SakeFlask />
      <Shape
        color="straw"
        d="M69 98C76 98 84 101 87 105C88 109 83 110 80 108C77 110 70 108 65 106Z"
      />
      <Shape
        color="indigo"
        d="M47 79C53 75 60 78 63 83L74 95L67 109L52 98C45 93 43 84 47 79Z"
      />
    </>
  );
}

function GlowInsideStitches() {
  return (
    <>
      <g stroke="none">
        <Oval color="straw" at={[0, 0]} size={[15, 15]} />
      </g>
      <circle r={15} strokeDasharray="4 4.4" />
    </>
  );
}

function WanderingMan() {
  return (
    <g transform="translate(-6.5 -10) scale(1.09)">
      <Shape
        color="straw"
        d="M70 60L90 63C95 61 100 63 99 67C99 72 93 74 88 71L68 72Z"
      />
      <path d="M94 30L99 114" strokeWidth={6.6} />
      <Cord color="soot" width={3.2} d="M94 30L99 114" />
      <Shape color="straw" d="M90 63C94 61 102 62 102 65C102 68 96 69 92 68Z" />
      <Shape color="indigo" d="M62 56L84 59L82 76L62 76Z" />
      <Shape
        color="straw"
        d="M62 84L74 108H82C86 109 86 114 82 115H68L50 90ZM42 84L34 101L22 106C19 109 22 114 26 113L42 107L58 88Z"
      />
      <Shape
        color="indigo"
        d="M42 47C32 54 30 70 28 92L35 88L39 97L46 90L52 99L58 91L65 98L69 90L77 94C78 78 78 60 66 48Z"
      />
      <Line d="M36 80L40 86" />
      <g transform="translate(60 69)">
        <GlowInsideStitches />
        <Jewel at={[0, 0]} />
      </g>
      <Gleam at={[80, 42]} />
      <Gleam at={[19, 56]} />
      <Shape color="straw" d="M25 78C23 85 24 91 28 92C33 92 35 86 35 79Z" />
      <Shape
        color="indigo"
        d="M42 49C32 51 26 62 22 80L28 78L31 83L38 79C40 72 46 66 47 58C48 52 46 49 42 49Z"
      />
      <Patch at={[34, 66]} turn={20} />
      <g transform="translate(24 4) rotate(8) scale(.82)" strokeWidth={2.2}>
        <CommonerHead />
      </g>
    </g>
  );
}

const MOMENTS: Record<"drunk" | "wandering", () => ReactNode> = {
  drunk: DrunkMan,
  wandering: WanderingMan,
};

export function JewelInRobe({ moment }: { moment: keyof typeof MOMENTS }) {
  const Man = MOMENTS[moment];
  return <Man />;
}
