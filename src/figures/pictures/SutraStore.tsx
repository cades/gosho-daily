import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

function Building() {
  return (
    <>
      <Shape color="paper" d="M10 26H110V96H10Z" />
      <Shape color="straw" d="M4 94H116V105H4Z" />
      <Shape color="straw" d="M2 105H118V116H2Z" />
      <Shape color="persimmon" d="M24 28H31V94H24ZM89 28H96V94H89Z" />
      <Shape color="soot" d="M18 4H102L118 22V29H2V22Z" />
      <Line d="M32 5L24 22M46 5L42 22M60 5V22M74 5L78 22M88 5L96 22M2 22H118" />
    </>
  );
}

function BarLock() {
  return (
    <>
      <path d="M46 64V52H74V64" strokeWidth={6.6} />
      <Cord color="straw" width={3} d="M46 64V52H74V64" />
      <Shape color="soot" d="M42 62H78V74H42Z" />
      <Shape color="straw" d="M37 60H44V76H37ZM76 60H83V76H76Z" />
    </>
  );
}

function ShutDoors() {
  return (
    <>
      <Shape color="earth" d="M31 29H60V94H31ZM60 29H89V94H60Z" />
      <Dots
        at={[
          [38, 37],
          [49, 37],
          [71, 37],
          [82, 37],
          [38, 86],
          [49, 86],
          [71, 86],
          [82, 86],
        ]}
        r={2}
      />
      <BarLock />
    </>
  );
}

function SutraRolls() {
  return (
    <>
      <Shape color="indigo" d="M43 55H77V69H43Z" />
      <Shape color="persimmon" d="M56 55H64V69H56Z" />
      <Oval color="paper" at={[43, 62]} size={[4, 7]} />
      <Oval color="paper" at={[77, 62]} size={[4, 7]} />
      <Shape color="soot" d="M37 70H83V76H77V94H71V76H49V94H43V76H37Z" />
    </>
  );
}

function OpenDoors() {
  return (
    <>
      <Shape color="ink" d="M31 29H89V94H31Z" />
      <Shape
        color="straw"
        stroke="none"
        d="M60 62L31 46V34ZM60 62L38 29H50ZM60 62L55 29H65ZM60 62L70 29H82ZM60 62L89 34V46ZM60 62L89 56V68ZM60 62L31 56V68ZM60 62L31 78V90ZM60 62L89 78V90Z"
      />
      <Shape color="paper" d="M36 70C34 26 86 26 84 70Z" />
      <SutraRolls />
      <Shape color="earth" d="M31 29L9 34V101L31 94ZM89 29L111 34V101L89 94Z" />
      <Dots
        at={[
          [15, 42],
          [25, 39],
          [15, 85],
          [25, 82],
          [95, 39],
          [105, 42],
          [95, 82],
          [105, 85],
        ]}
        r={2}
      />
    </>
  );
}

const ROD_AND_EIGHT_TEETH =
  "M0 0H78M29 0V9M36 0V9M43 0V9M50 0V9M57 0V9M64 0V9M71 0V9M78 0V9";

function EightToothedKey() {
  return (
    <g transform="translate(25 102)">
      <circle cx={-8} cy={0} r={7} strokeWidth={6.4} />
      <path d={ROD_AND_EIGHT_TEETH} strokeWidth={6.4} />
      <g className="stroke-gift-persimmon" strokeWidth={3}>
        <circle cx={-8} cy={0} r={7} />
        <path d={ROD_AND_EIGHT_TEETH} />
      </g>
    </g>
  );
}

export function SutraStore({ doors }: { doors: "locked" | "opened" }) {
  return (
    <>
      <Building />
      {doors === "locked" ? (
        <ShutDoors />
      ) : (
        <>
          <OpenDoors />
          <EightToothedKey />
        </>
      )}
    </>
  );
}
