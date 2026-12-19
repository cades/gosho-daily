import { Cord, Line, Oval, Shape } from "../gifts/shapes";
import { CommonerHead } from "./Commoner";
import { ScenePanel } from "./ScenePanel";

const AIM = "translate(36 70) rotate(-36)";
const BOW = "M10 -46C16 -42 18 -36 22 -29C31 -15 31 15 22 29C18 36 16 42 10 46";

function TurningSun() {
  return (
    <>
      <Cord
        color="straw"
        width={3}
        d="M94 8V9M74 14L77 17M69 30H71M111 13L110 14M110 47L112 49M93 53V55"
      />
      <Oval color="persimmon" at={[93, 31]} size={[17, 17]} />
      <Line d="M83 31C83 24 92 20 98 25M103 31C103 38 94 42 88 37" />
    </>
  );
}

function GatheringCloud() {
  return (
    <Shape
      color="soot"
      d="M116 76H86C79 76 78 66 86 66C86 58 96 56 100 62C104 54 112 54 116 58Z"
    />
  );
}

function DrawnBow() {
  return (
    <>
      <Shape color="paper" d="M-2 2L18 -1V9L0 13Z" />
      <path strokeWidth={7.4} d={BOW} />
      <Cord color="persimmon" width={3.8} d={BOW} />
      <path strokeWidth={5} d="M-6 -5H38" />
      <Cord color="straw" width={1.8} d="M-6 -5H38" />
      <Shape color="paper" d="M35 -11L49 -5L35 1L39 -5Z" />
      <Shape color="straw" d="M17 -1H28C34 -1 34 3 30 4C33 6 31 9 27 9H17Z" />
    </>
  );
}

export function BowmanAndSun() {
  return (
    <>
      <ScenePanel color="indigo" />
      <TurningSun />
      <GatheringCloud />
      <Shape
        color="leaf"
        d="M4 104C24 98 60 98 116 106Q114 116 102 116H18Q4 116 4 104Z"
      />
      <path strokeWidth={1.6} transform={AIM} d="M12 -45L-4 -5L12 45" />
      <Shape color="soot" d="M22 84L13 110H30L37 96L50 110H66L54 84Z" />
      <Shape color="paper" d="M24 62C18 70 18 80 20 90H56C56 78 54 68 46 60Z" />
      <Cord color="persimmon" width={4.5} d="M21 85H55" />
      <g transform="translate(10 19) rotate(-24 34 50) scale(.7)">
        <CommonerHead />
      </g>
      <g transform={AIM}>
        <DrawnBow />
        <Shape
          color="paper"
          d="M-5 -9L-20 -10C-28 -9 -29 1 -22 4L-4 12L4 4L-8 0Z"
        />
        <Oval color="straw" at={[-4, -4.5]} size={[5, 4.6]} />
      </g>
    </>
  );
}
