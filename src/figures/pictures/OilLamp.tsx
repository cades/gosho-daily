import { Cord, Line, Oval, Shape } from "../gifts/shapes";

function Flame() {
  return (
    <>
      <Shape
        color="persimmon"
        d="M27 12C39 27 45 37 43 48C41 59 33 63 27 63S13 59 11 48C9 37 19 31 27 12Z"
      />
      <Shape
        color="straw"
        d="M27 37C32 44 35 49 34 53C32 59 29 61 27 61S21 59 20 54C19 49 22 44 27 37Z"
      />
    </>
  );
}

function OilJar() {
  return (
    <g transform="translate(88 35) rotate(-58)">
      <Shape
        color="indigo"
        d="M-7 -20H7V-11C24 -7 27 12 15 24C8 28 -8 28 -15 24C-27 12 -24 -7 -7 -11Z"
      />
      <Shape color="indigo" d="M-10 -26H10V-19H-10Z" />
      <Cord color="straw" width={2.6} d="M13 13C17 8 16 2 12 -1" />
    </g>
  );
}

export function OilLamp() {
  return (
    <>
      <Shape color="soot" d="M42 84H60L62 104H40Z" />
      <Shape
        color="soot"
        d="M24 104H78C82 104 84 114 79 114H23C18 114 20 104 24 104Z"
      />
      <Shape color="earth" d="M7 68C8 84 26 91 51 91S94 84 95 68Z" />
      <Oval color="straw" at={[51, 68]} size={[44, 9]} />
      <Line d="M27 62C28 68 35 71 45 70M55 72C59 75 69 75 73 72" />
      <Flame />
      <path d="M63 29C61 38 64 50 64 69" strokeWidth={6.4} />
      <Cord color="straw" width={3} d="M63 29C61 38 64 50 64 69" />
      <OilJar />
    </>
  );
}
