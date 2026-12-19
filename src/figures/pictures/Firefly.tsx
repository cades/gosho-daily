import { Cord, Dots, Oval, Shape } from "../gifts/shapes";
import { ScenePanel } from "./ScenePanel";

const TAIL: [number, number] = [49, 41];

function Grass() {
  return (
    <Shape
      color="leaf"
      d="M30 116C28 86 40 54 80 44C92 42 102 46 108 54C98 50 90 50 82 52C54 60 42 86 42 116ZM16 116C18 98 14 82 8 70C22 80 28 98 27 116ZM46 116C48 100 56 88 70 82C62 92 57 104 56 116Z"
    />
  );
}

function Insect() {
  return (
    <g transform="rotate(-14 66 40)">
      <g opacity={0.2}>
        <Dots color="straw" at={[TAIL]} r={18} />
      </g>
      <g opacity={0.45}>
        <Dots color="straw" at={[TAIL]} r={11} />
      </g>
      <Cord
        color="straw"
        width={1.5}
        d="M84 37C88 34 90 31 90 28M84 38C89 37 93 35 95 32M62 45L60 50M69 46L69 51M76 45L79 50"
      />
      <Oval color="earth" at={[64, 39]} size={[14, 6.6]} />
      <Oval color="persimmon" at={[79, 39]} size={[5.4, 5.4]} />
      <Dots color="paper" at={[TAIL]} r={5.6} />
    </g>
  );
}

export function Firefly() {
  return (
    <>
      <ScenePanel color="ink" />
      <Grass />
      <Insect />
    </>
  );
}
