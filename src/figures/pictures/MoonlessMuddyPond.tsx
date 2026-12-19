import { Cord, Dots, Shape } from "../gifts/shapes";
import { POND, Reeds, Rocks } from "./MoonInPond";

export function MoonlessMuddyPond() {
  return (
    <>
      <Shape color="soot" d={POND} />
      <g stroke="none">
        <Shape
          color="earth"
          d="M36 34C48 24 70 24 80 32C88 39 76 42 66 40C54 38 44 48 37 44C32 41 32 37 36 34ZM62 58C76 50 98 52 104 62C106 70 94 70 84 68C74 66 66 72 60 68C56 65 58 61 62 58ZM40 80C50 74 66 78 72 84C76 90 64 94 54 92C46 92 36 86 40 80Z"
        />
      </g>
      <Cord
        color="straw"
        width={2}
        d="M50 54C54 51 58 51 62 54M88 82C92 79 96 79 100 82M84 46H92"
      />
      <Dots
        color="straw"
        at={[
          [46, 66],
          [74, 76],
          [92, 40],
          [58, 101],
          [66, 48],
        ]}
        r={1.5}
      />
      <Reeds />
      <Rocks />
    </>
  );
}
