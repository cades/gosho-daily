import { Cord, Line, Oval, Shape } from "../gifts/shapes";
import { ScenePanel } from "./ScenePanel";

export function MoonMarks() {
  return (
    <g stroke="none">
      <Shape
        color="straw"
        d="M42 32C47 25 59 27 59 34C59 41 51 40 49 45C46 49 37 42 42 32ZM70 40C76 36 85 40 83 47C81 53 72 51 69 46C67 43 68 41 70 40Z"
      />
    </g>
  );
}

function Moon() {
  return (
    <>
      <Oval color="paper" at={[58, 48]} size={[37, 37]} />
      <MoonMarks />
      <g stroke="none">
        <Shape
          color="straw"
          d="M60 60C65 56 73 60 71 66C69 72 62 70 58 74C53 77 47 72 51 67C54 63 57 63 60 60ZM34 54A4 4 0 1 1 34 62A4 4 0 1 1 34 54Z"
        />
      </g>
    </>
  );
}

function StormClouds() {
  return (
    <>
      <Shape
        color="soot"
        d="M11 59C5 50 12 39 22 42C23 29 40 25 46 36C54 28 68 34 67 45C77 40 87 48 83 57C81 63 77 65 71 65H23C17 65 14 64 11 59Z"
      />
      <Shape
        color="soot"
        d="M24 87C15 77 24 62 34 65C35 50 55 46 62 58C66 42 88 41 93 55C103 50 115 59 111 71C109 82 104 87 97 87Z"
      />
      <Line d="M22 42C27 41 31 44 32 49M67 45C63 45 60 47 59 50M34 65C39 64 44 67 44 72M93 55C87 55 83 59 83 64" />
    </>
  );
}

const PAMPAS_STRANDS =
  "M0 0C-1 -16 2 -31 13 -38C17 -40 22 -38 24 -33M3 -20C6 -25 12 -24 13 -18M6 -29C11 -33 17 -31 18 -25";

function PampasGrass({ place }: { place: string }) {
  return (
    <g transform={place}>
      <path strokeWidth={6} d={PAMPAS_STRANDS} />
      <Cord color="straw" width={2.8} d={PAMPAS_STRANDS} />
    </g>
  );
}

function Meadow() {
  return (
    <>
      <PampasGrass place="translate(105 104) scale(-1 1)" />
      <PampasGrass place="translate(12 104) scale(.9)" />
      <Shape
        color="leaf"
        d="M4 101C24 94 46 98 62 101C80 97 100 96 116 101V102Q116 116 102 116H18Q4 116 4 102Z"
      />
    </>
  );
}

export function FullMoon({ clouded = false }: { clouded?: boolean }) {
  return (
    <>
      <ScenePanel color="indigo" />
      <Moon />
      {clouded && <StormClouds />}
      <Meadow />
    </>
  );
}
