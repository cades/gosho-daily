import { Dots, Line, Shape } from "../gifts/shapes";
import { ScenePanel } from "./ScenePanel";

function FallingSnow() {
  return (
    <Dots
      color="paper"
      at={[
        [18, 20],
        [40, 14],
        [38, 34],
        [64, 22],
        [84, 13],
        [104, 24],
        [76, 34],
        [58, 37],
      ]}
      r={2.8}
    />
  );
}

function BuriedFence() {
  return (
    <>
      <Shape color="earth" d="M4 64H116V71H4Z" />
      <Shape color="earth" d="M16 42H25V90H16ZM92 42H101V90H92Z" />
      <Shape
        color="paper"
        d="M13 46C10 34 31 34 28 46C26 49 15 49 13 46ZM89 46C86 34 107 34 104 46C102 49 91 49 89 46Z"
      />
    </>
  );
}

function Mound() {
  return (
    <>
      <Shape
        color="paper"
        d="M4 83C10 82 14 79 17 74C22 65 31 67 36 62C40 49 51 44 60 45C71 45 79 52 82 62C92 62 99 69 102 77C106 81 111 82 116 82V102Q116 116 102 116H18Q4 116 4 102Z"
      />
      <g stroke="none" opacity={0.45}>
        <Shape
          color="indigo"
          d="M5 101C20 90 34 106 54 101C74 95 82 88 94 91C102 93 109 92 115 88V102Q115 115 102 115H18Q5 115 5 102Z"
        />
      </g>
      <Line d="M36 62C41 61 46 63 49 67M82 62C77 62 73 64 70 68M53 54C55 52 58 51 61 51M24 82C27 80 30 79 33 80M86 78C89 76 92 76 95 77" />
    </>
  );
}

export function SnowPile() {
  return (
    <>
      <ScenePanel color="indigo" />
      <FallingSnow />
      <BuriedFence />
      <Mound />
    </>
  );
}
