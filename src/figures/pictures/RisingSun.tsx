import { Cord, Line, Oval, Shape } from "../gifts/shapes";
import { ScenePanel } from "./ScenePanel";

function Sea() {
  return (
    <>
      <Shape color="indigo" d="M4 78H116V102Q116 116 102 116H18Q4 116 4 102Z" />
      <Cord
        color="persimmon"
        width={4}
        d="M36 85H84M44 93H70M54 101H78M52 109H62"
      />
      <Cord
        color="straw"
        width={2}
        d="M14 88H24M96 90H106M18 102H34M90 104H102"
      />
    </>
  );
}

function MorningClouds() {
  return (
    <>
      <Shape color="straw" d="M4 49H25A5 5 0 0 1 25 59H36A5 5 0 0 1 36 69H4Z" />
      <Shape color="straw" d="M116 57H95A5 5 0 0 0 95 67H116Z" />
      <Line d="M4 59H18" />
    </>
  );
}

export function RisingSun() {
  return (
    <>
      <ScenePanel color="paper" />
      <Cord
        color="persimmon"
        width={3.4}
        d="M60 12V19M35 18L38.5 24M85 18L81.5 24M17 37L23 40.500M103 37L97 40.5"
      />
      <Oval color="persimmon" at={[60, 62]} size={[34, 34]} />
      <Sea />
      <MorningClouds />
    </>
  );
}
