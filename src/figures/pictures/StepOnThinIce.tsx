import { Cord, Line, Shape } from "../gifts/shapes";

function DeepWater() {
  return (
    <>
      <Shape color="indigo" d="M4 81H116V103Q116 116 102 116H18Q4 116 4 103Z" />
      <Cord
        color="straw"
        width={2.4}
        d="M14 101C18 97 22 97 26 101S34 105 38 101M50 108C54 104 58 104 62 108S70 112 74 108M88 103C92 99 96 99 100 103S106 106 109 103"
      />
    </>
  );
}

function CrackingIce() {
  return (
    <>
      <Shape color="paper" d="M4 78H72L66 83L70 91H4Z" />
      <Shape color="paper" d="M116 78H94L99 84L94 91H116Z" />
      <Shape color="paper" d="M74 79L91 82L88 94L79 95L72 87Z" />
      <Line d="M54 78L58 84L54 91M36 78L33 84M106 78L108 84M82 81L80 88" />
    </>
  );
}

function SandaledLeg() {
  return (
    <>
      <Shape
        color="straw"
        d="M-9 -60H9L7 -20C8 -13 24 -13 28 -4H-11C-12 -10 -8 -14 -8 -20Z"
      />
      <Shape
        color="earth"
        d="M-13 -5H28C32 -5 32 0 28 0H-13C-16 0 -16 -5 -13 -5Z"
      />
      <Cord color="persimmon" width={3.2} d="M-8 -18L4 -5M8 -15L4 -5" />
    </>
  );
}

function RobeHem() {
  return (
    <>
      <Shape
        color="indigo"
        d="M36 3H90C91 20 95 36 99 49C91 53 82 54 73 53L68 46C54 49 38 47 23 41C31 29 35 17 36 3Z"
      />
      <Line d="M68 46C74 34 77 18 77 3M50 12C49 22 46 31 42 38M88 18C88 28 90 37 92 43" />
    </>
  );
}

export function StepOnThinIce() {
  return (
    <>
      <DeepWater />
      <CrackingIce />
      <g transform="translate(26 70) rotate(24)">
        <SandaledLeg />
      </g>
      <g transform="translate(78 78)">
        <SandaledLeg />
      </g>
      <RobeHem />
    </>
  );
}
