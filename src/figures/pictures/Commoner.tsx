import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

export const FACE =
  "M30 20C42 14 52 20 53 31L57.5 38.5C58 40.5 56 41.5 54 41.5C54 49 50 55 42 55C30 56 20 48 20 36C20 28 24 22 30 20Z";
export const HAIR =
  "M53 27C46 25 42 29 41 35L34 47C31 51 27 52 24 50C12 42 13 21 28 16C39 12 50 17 53 27Z";
const TOPKNOT = "M26 18L18 9C21 4 29 2 34 5L34 17Z";

export const HEAD_OUTLINES = [FACE, HAIR, TOPKNOT];

export function CommonerHead() {
  return (
    <>
      <Shape color="straw" d={FACE} />
      <Shape color="soot" d={TOPKNOT} />
      <Shape color="soot" d={HAIR} />
      <Cord color="persimmon" width={3} d="M24.5 14.5L33.5 12" />
      <Oval color="straw" at={[35.5, 39]} size={[3.6, 4.8]} />
      <Dots at={[[48.5, 35]]} r={1.9} />
      <Line d="M50 47.5H53" />
    </>
  );
}
