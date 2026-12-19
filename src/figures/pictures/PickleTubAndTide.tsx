import { Cord, Line, Oval, Shape } from "../gifts/shapes";
import { ScenePanel } from "./ScenePanel";

type Tide = "high" | "low";

function PickledTurnip() {
  return (
    <>
      <Shape
        color="leaf"
        d="M8 1C6 -9 16 -15 28 -11C30 -3 22 5 8 1ZM-4 -1C-16 1 -23 -5 -22 -12C-10 -15 0 -10 -4 -1Z"
      />
      <Shape color="paper" d="M-10 0C-8 -8 9 -8 11 0C10 8 -8 8 -10 0Z" />
      <Line d="M10 -1L21 -7M-5 -3L-14 -9" />
    </>
  );
}

function FullBrine() {
  return (
    <>
      <Oval color="indigo" at={[60, 63]} size={[37, 13.5]} />
      <g transform="translate(59 65)">
        <PickledTurnip />
      </g>
    </>
  );
}

function SunkenBrine() {
  return (
    <>
      <Line d="M36 52V60M60 49V57M84 52V60" />
      <Shape color="indigo" d="M27 73C40 64 80 64 93 73C82 82 38 82 27 73Z" />
      <g transform="translate(58.5 74) scale(.74)">
        <PickledTurnip />
      </g>
    </>
  );
}

const BRINES = { high: FullBrine, low: SunkenBrine } as const;

function Tub({ tide }: { tide: Tide }) {
  const Brine = BRINES[tide];
  return (
    <>
      <Shape color="earth" d="M18 63L27 106C40 114 80 114 93 106L102 63Z" />
      <Line d="M40 78L44 111M60 80V112M80 78L76 111" />
      <Shape
        color="straw"
        d="M22 85C42 97 78 97 98 85L97 92C78 104 42 104 23 92Z"
      />
      <Shape color="soot" d="M18 63C18 41 102 41 102 63C102 85 18 85 18 63Z" />
      <Brine />
    </>
  );
}

const SEA_AT = {
  high: "M4 24H116V60C108 64 98 58 88 61C70 66 46 58 30 62C20 65 12 60 4 62Z",
  low: "M4 24H116V32C106 36 92 30 78 33C62 37 46 30 30 33C20 36 12 32 4 34Z",
} as const;

const SHORE_ROCK_AT = {
  high: "M100 42C101 37 109 37 111 42Z",
  low: "M95 52C94 44 99 37 105 38C111 38 114 45 112 52C108 55 99 55 95 52Z",
} as const;

export function PickleTubAndTide({ tide }: { tide: Tide }) {
  return (
    <>
      <ScenePanel color="straw" />
      <Shape color="paper" d="M4 24V18Q4 4 18 4H102Q116 4 116 18V24Z" />
      <Shape color="indigo" d={SEA_AT[tide]} />
      <Cord color="straw" width={2} d="M14 29H26M54 29H68M92 29H104" />
      <Shape color="soot" d={SHORE_ROCK_AT[tide]} />
      <Tub tide={tide} />
    </>
  );
}
