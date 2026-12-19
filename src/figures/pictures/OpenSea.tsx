import { Cord, Line, Shape } from "../gifts/shapes";
import { ScenePanel } from "./ScenePanel";

const RIVERS = [
  "M14 26C18 34 8 40 10 48C11 55 14 58 14 66H24C24 58 20 52 19 46C18 40 24 34 16 26Z",
  "M43 26C50 33 36 38 33 45C31 52 37 56 37 66H48C48 57 43 53 43 47C44 41 54 34 46 26Z",
  "M65 26C60 33 70 38 72 45C73 52 66 56 65 66H78C79 58 84 52 82 45C80 38 66 33 68 26Z",
  "M101 26C107 33 96 39 92 46C90 53 97 57 97 66H107C108 58 102 53 102 47C104 41 112 34 104 26Z",
];

function LandWithRivers() {
  return (
    <>
      <Shape color="leaf" d="M4 28H116V66H4Z" />
      {RIVERS.map((d) => (
        <Shape key={d} color="indigo" d={d} />
      ))}
    </>
  );
}

function Sea() {
  return (
    <>
      <Shape
        color="indigo"
        stroke="none"
        d="M4 64Q60 54 116 64V102Q116 116 102 116H18Q4 116 4 102Z"
      />
      <Line d="M4 64L14 62M24 61L37 59.8M48 59.2H65M78 59.6L97 61.2M107 62.5L116 64" />
      <Line d="M4 62V102Q4 116 18 116H102Q116 116 116 102V62" />
      <Cord
        color="straw"
        width={2.8}
        d="M10 78C16 73 21 73 26 78C31 83 36 83 41 78M54 73C59 69 64 69 69 73C74 77 79 77 84 73M96 80C100 76 105 76 109 80M30 94C36 89 41 89 46 94C51 99 56 99 61 94M74 92C80 87 85 87 90 92C95 97 100 97 105 92M14 108C19 104 24 104 28 108M54 109C60 104 65 104 70 109C75 113 80 113 85 109"
      />
    </>
  );
}

export function OpenSea() {
  return (
    <>
      <ScenePanel color="paper" />
      <LandWithRivers />
      <Shape
        color="soot"
        d="M4 28V22L16 14L28 24L43 10L59 26L79 12L91 22L102 15L116 24V28Z"
      />
      <Sea />
    </>
  );
}
