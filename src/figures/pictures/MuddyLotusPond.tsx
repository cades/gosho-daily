import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

function PetalPair({ d }: { d: string }) {
  return (
    <>
      <Shape color="paper" d={d} />
      <Shape color="paper" d={d} transform="matrix(-1 0 0 1 120 0)" />
    </>
  );
}

function Lotus() {
  return (
    <>
      <PetalPair d="M60 62C42 58 30 38 34 16C50 22 60 40 60 62Z" />
      <Shape color="paper" d="M60 62C46 46 46 20 60 5C74 20 74 46 60 62Z" />
      <PetalPair d="M60 62C44 66 20 58 10 37C29 33 50 42 60 62Z" />
      <PetalPair d="M60 64C48 67 37 60 32 47C45 43 56 52 60 64Z" />
    </>
  );
}

function Pond() {
  return (
    <>
      <Oval color="soot" at={[60, 94]} size={[56, 22]} />
      <Shape
        stroke="none"
        color="earth"
        d="M10 92C16 82 30 88 40 84C50 80 58 86 50 90C42 94 34 92 28 97C22 102 8 100 10 92ZM66 102C74 96 84 102 92 101C102 98 108 102 100 106C90 112 70 114 66 108C64 106 64 104 66 102Z"
      />
      <Dots
        color="straw"
        at={[
          [38, 109],
          [13, 101],
          [84, 108],
        ]}
        r={1.8}
      />
    </>
  );
}

export function MuddyLotusPond() {
  return (
    <>
      <Pond />
      <Shape
        color="leaf"
        d="M92 88L112 85C114 92 105 98.5 92 98.5C79 98.5 71 94 71 88C71 82 80 77.5 92 77.5C98 77.5 103 78.5 107 80.5Z"
      />
      <Line d="M85 88H78M89 92L86 95M96 92L100 95" />
      <path d="M60 94V64" strokeWidth={7.8} />
      <Cord color="leaf" width={4.2} d="M60 94V64" />
      <Shape
        color="earth"
        d="M42 98C47 94 54 96 60 94C67 95 74 94 79 98C74 104 48 104 42 98Z"
      />
      <Lotus />
    </>
  );
}
