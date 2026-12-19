export type TornSides = { front: boolean; back: boolean };

const FRONT = /前|開頭|篇首/;
const BACK = /後|末|結尾|篇尾|以下/;
const NAMES_WHAT_IS_LEFT = /只有|只剩|只留|只存|僅存|僅剩/;

export function tornSides(missing: string | null): TornSides {
  const sides = {
    front: FRONT.test(missing ?? ""),
    back: BACK.test(missing ?? ""),
  };
  const namesWhatIsLeft = NAMES_WHAT_IS_LEFT.test(missing ?? "");
  return namesWhatIsLeft && sides.front !== sides.back
    ? { front: sides.back, back: sides.front }
    : sides;
}
