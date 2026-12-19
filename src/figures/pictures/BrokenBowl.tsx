import { Dots, Line, Shape } from "../gifts/shapes";
import { Gleam } from "./WornGoldBag";

const OUTSIDE =
  "M5 34C5 64 24 88 50 88C62 88 73 83 82 74L73 64L64 69L63 54L52 56L50 50C24 50 5 43 5 34Z";
const INSIDE =
  "M5 34C5 25 25 18 51 18C66 18 79 20 87 24L79 33L91 42L84 53L94 57C91 64 87 69 82 74L50 66C30 66 8 56 5 34Z";
const BIG_SHARD = "M76 100L83 86L92 90L99 80L115 91C114 104 102 114 85 115Z";
const SMALL_SHARD = "M8 104L20 96L30 105L19 114Z";
const CHIP = "M50 108L59 103L64 111L55 115Z";

function Pieces({
  outside,
  inside,
}: {
  outside: "soot" | "straw";
  inside: "earth";
}) {
  return (
    <>
      <Shape color={outside} d="M36 84H65L69 96C60 100 41 100 32 96Z" />
      <Shape color={inside} d={INSIDE} />
      <Shape color={outside} d={OUTSIDE} />
      <Shape color={outside} d={BIG_SHARD} />
      <Shape color={outside} d={SMALL_SHARD} />
      <Shape color={inside} d={CHIP} />
    </>
  );
}

function ClayBowl() {
  return (
    <>
      <Pieces outside="soot" inside="earth" />
      <Line d="M50 50L45 60L50 67L44 76M20 24L25 31L22 36M92 90L94 101" />
      <Dots
        at={[
          [18, 54],
          [26, 64],
          [32, 58],
          [36, 74],
          [60, 78],
          [101, 94],
          [88, 106],
        ]}
        r={1.2}
      />
    </>
  );
}

function GoldBowl() {
  return (
    <>
      <Pieces outside="straw" inside="earth" />
      <g stroke="none">
        <Shape
          color="paper"
          d="M12 49C16 64 26 75 38 80C42 82 44 78 41 76C30 70 22 62 18 50C16 46 11 45 12 49ZM103 88L110 93C109 98 106 102 102 105L98 103C102 99 104 95 103 88Z"
        />
      </g>
      <Gleam at={[103, 22]} />
      <Gleam at={[14, 88]} />
      <Gleam at={[66, 34]} />
    </>
  );
}

const BOWLS = { clay: ClayBowl, gold: GoldBowl } as const;

export function BrokenBowl({ of: material }: { of: keyof typeof BOWLS }) {
  const Bowl = BOWLS[material];
  return <Bowl />;
}
