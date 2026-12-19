import { Cord, Line, Shape } from "../gifts/shapes";

function GraveMound() {
  return (
    <>
      <Shape color="leaf" d="M3 112C3 70 24 36 60 36C96 36 117 70 117 112Z" />
      <Line d="M14 88L17 82L19 89M22 66L26 61L27 68M97 66L99 60L103 67M102 88L105 82L108 89" />
    </>
  );
}

function Headstone() {
  return (
    <>
      <Shape color="soot" d="M28 101H92L97 114H23Z" />
      <Shape color="paper" d="M33 102V30C33 9 87 9 87 30V102Z" />
      <Line d="M76 70H81M72 94H78M41 36L44 31" />
    </>
  );
}

function HungSword() {
  return (
    <g transform="rotate(7 60 20)">
      <Cord
        color="persimmon"
        width={3}
        d="M54 48C45 34 48 20 59 11C71 20 75 34 66 48"
      />
      <Shape color="straw" d="M53.5 20C53.5 14 66.5 14 66.5 20V23H53.5Z" />
      <Shape color="soot" d="M55.5 23H64.5V40H55.5Z" />
      <Line d="M55.5 28.5H64.5M55.5 34H64.5" />
      <Shape color="straw" d="M47 40H73L70 48H50Z" />
      <Shape color="indigo" d="M53 48H67V94C67 99 53 99 53 94Z" />
      <Shape
        color="straw"
        d="M53 56H67V62H53ZM53 86H67V94C67 99 53 99 53 94Z"
      />
      <Line d="M60 67V81" />
    </g>
  );
}

export function SwordOnGrave() {
  return (
    <>
      <GraveMound />
      <Headstone />
      <HungSword />
    </>
  );
}
