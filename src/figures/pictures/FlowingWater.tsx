import { Cord, Oval, Shape } from "../gifts/shapes";

type Point = [number, number];

function GrassTuft({ at: [x, y] }: { at: Point }) {
  return (
    <Shape
      color="leaf"
      transform={`translate(${x} ${y})`}
      d="M-8 0C-9 -8 -12 -13 -16 -16C-9 -16 -5 -12 -3 -7C-3 -15 -1 -21 3 -25C5 -18 5 -12 3 -7C6 -11 10 -13 15 -13C11 -9 9 -5 8 0C4 2 -4 2 -8 0Z"
    />
  );
}

function River() {
  return (
    <>
      <Shape
        color="indigo"
        d="M74 4C98 2 114 7 113 17C111 30 78 32 73 43C69 54 115 56 117 82C118 100 102 115 80 116H9C3 116 2 110 6 106C20 94 56 94 54 79C52 65 20 62 22 39C24 18 48 6 74 4Z"
      />
      <Cord
        color="straw"
        width={2.8}
        d="M103 13C99 9 95 9 91 12C87 15 83 15 79 12M66 16C48 19 37 26 34 37M98 21C80 23 64 29 57 38M40 49C46 57 58 59 67 64M67 49C70 57 80 60 88 64M101 72C107 80 106 92 98 99M78 71C86 77 86 88 76 94M88 108C84 104 80 104 76 108C72 112 68 112 64 108M60 98C56 94 52 94 48 98C44 102 40 102 36 98M44 109C40 105 36 105 32 109C28 113 24 113 20 109"
      />
    </>
  );
}

export function FlowingWater() {
  return (
    <>
      <River />
      <GrassTuft at={[100, 48]} />
      <GrassTuft at={[19, 82]} />
      <Oval color="soot" at={[37, 79]} size={[10, 7]} />
      <Oval color="earth" at={[24, 86]} size={[9, 6.4]} />
      <Oval color="earth" at={[86, 43]} size={[9, 6.6]} />
    </>
  );
}
