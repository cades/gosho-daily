import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

type Point = [number, number];

const MIRROR_CENTER: Point = [63, 53];
const FACE_SIZE: Point = [31, 31];

function LacquerLimb({ d }: { d: string }) {
  return (
    <>
      <path d={d} strokeWidth={7.4} />
      <Cord color="soot" width={3.8} d={d} />
    </>
  );
}

function Stand() {
  return (
    <>
      <LacquerLimb d="M63 95C52 93 50 109 39 112.5C34 113.5 32 108.5 36 106.5" />
      <LacquerLimb d="M63 95C74 93 76 109 87 112.5C92 113.5 94 108.5 90 106.5" />
      <LacquerLimb d="M63 40C42 41 34 36 26 30C19 25 13 29 16 34" />
      <LacquerLimb d="M63 40C84 41 92 36 100 30C107 25 113 29 110 34" />
      <LacquerLimb d="M63 10V114" />
      <Oval color="earth" at={[63, 95]} size={[6.5, 4.2]} />
      <Oval color="straw" at={[63, 5]} size={[3.4, 3.4]} />
      <Cord
        color="persimmon"
        width={2.4}
        d="M59 12.2H67M59 12.2L50 22M67 12.2L76 22"
      />
    </>
  );
}

function Blossom({ at: [x, y], turn = 0 }: { at: Point; turn?: number }) {
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${turn}) scale(1.35)`}
      strokeWidth={1.1}
    >
      <Shape
        color="persimmon"
        d="M1.8 -2.4A2.3 2.3 0 1 1 2.9 .9A2.3 2.3 0 1 1 0 3A2.3 2.3 0 1 1 -2.9 .9A2.3 2.3 0 1 1 -1.8 -2.4A2.3 2.3 0 1 1 1.8 -2.4Z"
      />
      <Dots color="straw" at={[[0, 0]]} r={1.5} />
    </g>
  );
}

function PlumBranchInJar({
  at: [x, y],
  scale = 1,
}: {
  at: Point;
  scale?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Cord
        color="soot"
        width={2.6}
        d="M0 -20C-1 -30 2 -36 2 -44C2 -52 5 -58 7 -64M1 -31L-7 -41M2 -42L13 -48"
      />
      <Shape
        color="indigo"
        d="M-3.5 -22H3.5V-17.5C10 -14 10 -4 6.5 0H-6.5C-10 -4 -10 -14 -3.5 -17.5Z"
      />
      <Blossom at={[-7, -43]} turn={-12} />
      <Blossom at={[13, -49]} turn={20} />
      <Blossom at={[3, -62]} />
    </g>
  );
}

function Rim() {
  return (
    <Shape
      color="earth"
      fillRule="evenodd"
      d="M28 53A35 35 0 1 1 98 53A35 35 0 1 1 28 53ZM32 53A31 31 0 1 1 94 53A31 31 0 1 1 32 53Z"
    />
  );
}

function Tarnish() {
  return (
    <>
      <g stroke="none">
        <Shape
          color="earth"
          d="M69 45C72 41 76 45 80 42C85 40 87 45 84 48C86 52 80 54 77 52C74 56 67 54 69 50C66 49 67 46 69 45ZM68 71C71 68 74 71 77 69C81 70 80 75 76 75C75 79 70 79 69 76C65 76 65 72 68 71Z"
        />
        <Shape
          color="leaf"
          d="M94.5 61C90 62 92 67 88 68C88 72 83 71 82 75C78 74 77 79 73 78C70 81 67 79 64 85.5C80 85 92 76 94.5 61ZM31 45C35 45 34 40 38 40C38 36 43 37 43 33C47 34 47 29 50 30C53 28 52 25 56 21C42 24 33 33 31 45Z"
        />
      </g>
      <Dots
        color="leaf"
        at={[
          [61, 72],
          [84, 56],
          [42, 43],
        ]}
        r={1.6}
      />
      <Dots
        at={[
          [68, 62],
          [70, 38],
          [43, 56],
        ]}
        r={1.1}
      />
      <g strokeWidth={1.1}>
        <Line d="M71 30L62 37M76 32L71 36M66 66L74 59" />
      </g>
    </>
  );
}

function Reflection() {
  return <PlumBranchInJar at={[54, 78]} scale={0.66} />;
}

function CloudedFace() {
  return (
    <>
      <Oval color="soot" at={MIRROR_CENTER} size={FACE_SIZE} />
      <g opacity={0.35}>
        <Reflection />
      </g>
      <Tarnish />
    </>
  );
}

function PolishedFace() {
  return (
    <>
      <Oval color="paper" at={MIRROR_CENTER} size={FACE_SIZE} />
      <Cord color="straw" width={3.4} d="M73 41L82 32M75 50L87 38" />
      <Reflection />
    </>
  );
}

const FACES = { clouded: CloudedFace, polished: PolishedFace } as const;

export function BronzeMirror({ face }: { face: keyof typeof FACES }) {
  const Face = FACES[face];
  return (
    <>
      <Stand />
      <Face />
      <Rim />
      <PlumBranchInJar at={[16.5, 115]} />
    </>
  );
}
