import { Cord, Line, Oval, Shape } from "../gifts/shapes";

type Dye = "pale" | "deep";

const HANGING_CLOTH =
  "M30 14H106V98C98 105 92 95 84 100C76 106 70 96 62 101C52 107 42 97 30 101Z";
const FOLD_OVER_POLE = "M30 6H106C110 6 110 22 106 22H30C26 22 26 6 30 6Z";

const DYE_LAYERS = {
  pale: { under: "paper", over: "indigo", opacity: 0.58 },
  deep: { under: "indigo", over: "ink", opacity: 0.36 },
} as const;

function Dyed({ dye, d }: { dye: Dye; d: string }) {
  const { under, over, opacity } = DYE_LAYERS[dye];
  return (
    <>
      <Shape color={under} stroke="none" d={d} />
      <Shape color={over} fillOpacity={opacity} d={d} />
    </>
  );
}

function DryingPole() {
  return (
    <>
      <path d="M6 13H114" strokeWidth={9} />
      <Cord color="straw" width={5.4} d="M6 13H114" />
      <Line d="M18 10.500V15.500" />
    </>
  );
}

function Cloth({ dye }: { dye: Dye }) {
  return (
    <>
      <Dyed dye={dye} d={HANGING_CLOTH} />
      <Line d="M50 30C53 48 48 70 50 92M74 28C70 46 76 60 73 84M92 32C95 50 90 70 93 88" />
      <Dyed dye={dye} d={FOLD_OVER_POLE} />
    </>
  );
}

function IndigoLeaf({
  at: [x, y],
  turn,
}: {
  at: [number, number];
  turn: number;
}) {
  return (
    <Shape
      color="leaf"
      transform={`translate(${x} ${y}) rotate(${turn})`}
      d="M0 0C-8 -6 -8 -18 0 -27C8 -18 8 -6 0 0ZM0 -4V-18"
    />
  );
}

const FLOWERS: [number, number][] = [
  [31, 62],
  [25, 59],
  [31, 55],
  [25, 52],
  [30, 48],
  [26, 45],
  [28, 40],
];

function IndigoPlant() {
  return (
    <>
      <path d="M30 116C28 96 34 76 28 54" strokeWidth={5.6} />
      <Cord color="leaf" width={2.4} d="M30 116C28 96 34 76 28 54" />
      <IndigoLeaf at={[30, 80]} turn={58} />
      <IndigoLeaf at={[30, 76]} turn={-52} />
      <IndigoLeaf at={[30, 98]} turn={72} />
      <IndigoLeaf at={[29, 96]} turn={-66} />
      <IndigoLeaf at={[30, 112]} turn={48} />
      <IndigoLeaf at={[29, 112]} turn={-48} />
      {FLOWERS.map(([x, y]) => (
        <Oval key={y} color="persimmon" at={[x, y]} size={[3.4, 3]} />
      ))}
    </>
  );
}

function DyeVat() {
  return (
    <>
      <Shape color="earth" d="M6 82L12 114C28 118 48 118 64 114L70 82Z" />
      <Oval color="straw" at={[38, 82]} size={[32, 8]} />
      <Oval color="indigo" at={[38, 83]} size={[26, 5]} />
      <Line d="M8 93C26 98 50 98 68 93M11 107C28 111 48 111 65 107" />
    </>
  );
}

export function DyedCloth({ dye }: { dye: Dye }) {
  return (
    <>
      <DryingPole />
      <Cloth dye={dye} />
      {dye === "pale" ? <IndigoPlant /> : <DyeVat />}
    </>
  );
}
