import { Cord, Shape } from "../gifts/shapes";
import { ScenePanel } from "./ScenePanel";

function Star({ at: [x, y] }: { at: [number, number] }) {
  return (
    <Shape
      color="paper"
      transform={`translate(${x} ${y}) scale(.9)`}
      d="M0 -14C1.5 -5 5 -1.5 14 0C5 1.5 1.5 5 0 14C-1.5 5 -5 1.5 -14 0C-5 -1.5 -1.5 -5 0 -14Z"
    />
  );
}

export function MoonAndThreeStars() {
  return (
    <>
      <ScenePanel color="indigo" />
      <Shape color="paper" d="M39 41A34 34 0 0 0 103 68A46 46 0 0 1 39 41Z" />
      <Cord color="straw" width={2.6} d="M43 66C47 76 54 82 64 84" />
      <Star at={[20, 67]} />
      <Star at={[64, 26]} />
      <Star at={[99, 40]} />
      <Shape
        color="leaf"
        d="M4 103C22 95 42 98 60 102C80 97 100 97 116 102V102Q116 116 102 116H18Q4 116 4 102Z"
      />
    </>
  );
}
