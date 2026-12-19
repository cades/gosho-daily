import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

function Cow() {
  return (
    <>
      <Cord color="soot" width={3} d="M111 34C117 44 115 58 113 68" />
      <Oval color="soot" at={[112.5, 73]} size={[3.4, 6]} />
      <Shape
        color="straw"
        d="M79 70C78 78 80 82 83 82V86H86V82C91 82 93 78 93 70Z"
      />
      <Shape color="earth" d="M66 56V112H78V74H92V112H104L108 50Z" />
      <Shape color="soot" d="M66 105H78V112H66ZM92 105H104.6L104 112H92Z" />
      <Shape
        color="earth"
        d="M44 30C56 18 70 20 82 19C98 17 112 22 113 38C114 56 108 72 92 75C78 78 68 74 62 64C56 62 52 58 50 54Z"
      />
      <Shape
        color="paper"
        d="M79 36C84 29 93 34 99 33C106 36 104 49 96 51C90 53 88 47 82 48C75 47 75 41 79 36Z"
      />
      <Shape
        color="straw"
        d="M36 20C28 17 26 10 29 4C32 10 36 12 41 14ZM45 17C45 12 49 8 56 7C55 13 54 18 50 21Z"
      />
      <Shape color="earth" d="M49 22C58 16 64 18 66 23C61 29 55 30 49 28Z" />
      <Shape
        color="earth"
        d="M34 18C42 13 51 17 53 26C54 38 46 46 38 55C32 60 22 58 21 51C21 44 28 34 34 18Z"
      />
      <Shape
        color="straw"
        d="M27 41C34 41 40 46 40 52C34 61 21 59 21 51C21 47 24 43 27 41Z"
      />
      <Dots at={[[38, 29]]} r={2} />
      <Dots at={[[27, 48]]} r={1.4} />
    </>
  );
}

function Calf() {
  return (
    <>
      <Shape
        color="straw"
        d="M24 78C34 70 54 74 62 86C68 96 66 110 56 112H16C10 112 8 106 14 104C12 96 14 86 24 78Z"
      />
      <Line d="M56 112H36C34 106 40 102 48 103M14 104H28" />
      <Shape color="straw" d="M28 70C36 66 42 70 42 76C36 80 30 78 26 76Z" />
      <Shape
        color="straw"
        d="M14 66C22 60 32 66 31 76C30 84 24 90 14 91C6 92 2 86 5 81C9 77 9 70 14 66Z"
      />
      <Dots at={[[17, 76]]} r={1.9} />
      <Dots at={[[7.5, 84]]} r={1.2} />
    </>
  );
}

export function CowAndCalf() {
  return (
    <>
      <Cow />
      <Calf />
      <Shape
        color="persimmon"
        d="M24 57C22 62 22 66 25 68C29 69 31 64 31 58Z"
      />
    </>
  );
}
