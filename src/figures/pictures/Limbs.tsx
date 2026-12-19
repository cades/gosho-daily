import { Cord } from "../gifts/shapes";

export type Limb = { d: string; width: number };

const OUTLINE = 3.6;

export function Limbs({ limbs }: { limbs: Limb[] }) {
  return (
    <>
      {limbs.map(({ d, width }) => (
        <path key={d} d={d} strokeWidth={width + OUTLINE} />
      ))}
      {limbs.map(({ d, width }) => (
        <Cord key={d} color="soot" d={d} width={width} />
      ))}
    </>
  );
}
