import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";
import { CommonerHead, FACE, HAIR } from "./Commoner";

const LAP =
  "M24 48C10 54 4 78 3 114H84C88 106 84 98 74 96L56 90C56 74 52 58 42 50Z";
const EAR = { at: [35.5, 39], size: [3.6, 4.8] } satisfies {
  at: [number, number];
  size: [number, number];
};

function SickChild() {
  return (
    <>
      <Shape
        color="straw"
        d="M82 92C88 84 95 86 98 92L107 100C112 95 118 97 117 103V111H92Z"
      />
      <Shape
        color="leaf"
        d="M58 72C50 82 52 102 62 111H92C96 104 97 96 94 88C89 86 85 80 82 74C76 68 64 66 58 72Z"
      />
      <g
        transform="translate(45 33) rotate(-30 34 40) scale(.7)"
        strokeWidth={2.4}
      >
        <Shape color="straw" d={FACE} />
        <Shape color="soot" d="M24 22L14 18C10 12 18 6 24 10L32 18Z" />
        <Shape color="soot" d={HAIR} />
        <Oval color="straw" {...EAR} />
        <Dots color="persimmon" at={[[44, 44]]} r={4} />
        <Line d="M44.5 36C46 39 50 39 51.5 37M50 49C51 47 53 47 54 48.5" />
        <Shape
          color="paper"
          d="M37 13C45 12 53 18 55 28L45 31C43 26 40 22 34 22Z"
        />
      </g>
    </>
  );
}

function Mother() {
  return (
    <>
      <g
        transform="translate(12 4) rotate(22 34 40) scale(.84)"
        strokeWidth={2.1}
      >
        <Shape
          color="soot"
          d="M18 34C6 44 2 62 4 84C6 90 14 90 16 84C16 66 20 56 30 48Z"
        />
        <Cord color="persimmon" width={4} d="M6.5 64L15 65.2" />
        <Shape color="straw" d={FACE} />
        <Shape color="soot" d={HAIR} />
        <Oval color="straw" {...EAR} />
        <Line d="M45 35C46.5 38 50 38 51.5 36M50 49C51 47.5 53 47.5 54 48.5" />
        <Shape
          color="indigo"
          strokeWidth={1.4}
          d="M47 40.5C50 44 49 47 46.5 47C44 47 44 43.5 47 40.5Z"
        />
      </g>
      <Shape color="straw" d="M86 80C92 77 99 79 100 84C102 90 97 97 87 96Z" />
      <Shape
        color="persimmon"
        d="M22 58C22 48 36 46 42 54L60 80L86 77C92 80 92 96 86 99L56 102C48 102 42 98 38 92L24 70Z"
      />
    </>
  );
}

function Needle() {
  return (
    <g strokeWidth={1.4}>
      <Shape color="paper" d="M93.5 62L98.5 61L106 99Z" />
      <Oval color="persimmon" at={[92, 50]} size={[2.2, 7.5]} turn={-13} />
    </g>
  );
}

function Father() {
  return (
    <>
      <g
        transform="translate(12 1) rotate(20 34 40) scale(.84)"
        strokeWidth={2.1}
      >
        <CommonerHead />
      </g>
      <Needle />
      <Shape
        color="straw"
        d="M79 76L87 60C90 54 97 55 97 59C101 60 101 65 97 66C98 71 95 74 92 75L86 88Z"
      />
      <Shape
        color="indigo"
        d="M22 58C22 48 36 46 42 54L59 81L80 71C87 75 90 86 87 92L60 102C51 104 44 100 39 92L24 70Z"
      />
    </>
  );
}

const PARENTS = {
  mother: { robe: "persimmon", Parent: Mother },
  father: { robe: "indigo", Parent: Father },
} as const;

export function ParentAndSickChild({
  parent,
}: {
  parent: keyof typeof PARENTS;
}) {
  const { robe, Parent } = PARENTS[parent];
  return (
    <>
      <Shape color={robe} d={LAP} />
      <SickChild />
      <Parent />
    </>
  );
}
