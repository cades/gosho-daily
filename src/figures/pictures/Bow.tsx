import { Cord } from "../gifts/shapes";

const BOWS = {
  taut: {
    limb: "M12 110C6 104 12 96 13 88C10 46 46 10 88 13C96 12 104 6 110 12",
    string: "M12 110L110 12",
    bindings:
      "M15.4 80.6L10.4 80.4M16.6 70.1L11.7 69.1M55.9 21.2L53.8 16.6M65.6 17.7L64.3 12.9M75.9 15.7L75.3 10.8",
    grip: "M22 50C26 42 32 36 38 31",
  },
  slack: {
    limb: "M12 110C6 104 14 98 19 91C32 62 62 32 91 19C98 14 104 6 110 12",
    string:
      "M110 12C120 32 100 42 104 60C108 78 86 78 82 94C77 111 58 98 46 110C36 119 20 119 12 110",
    bindings:
      "M25.6 83.5L21.2 81.1M30.8 75L26.6 72.2M75 30.8L72.2 26.6M83.5 25.6L81.1 21.2",
    grip: "M41 58C46 52 51 47 56 43",
  },
} as const;

export function Bow({ tension }: { tension: keyof typeof BOWS }) {
  const { limb, string, bindings, grip } = BOWS[tension];
  return (
    <>
      <path d={string} strokeWidth={5.6} />
      <Cord color="straw" width={2.4} d={string} />
      <path d={limb} strokeWidth={12} />
      <Cord color="soot" width={8.4} d={limb} />
      <Cord color="straw" width={2.8} d={bindings} />
      <path d={grip} strokeWidth={13.6} />
      <Cord color="persimmon" width={10} d={grip} />
    </>
  );
}
