import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

export function HenOnEggs() {
  return (
    <>
      <Shape
        color="soot"
        d="M84 50C84 34 90 18 100 15C106 14 107 20 104 24C111 23 115 28 110 33C117 34 118 41 112 44C110 58 104 66 96 72Z"
      />
      <Shape
        color="earth"
        d="M27 24C33 15 47 17 50 28C53 40 62 46 76 45C88 44 96 48 99 58C104 78 92 96 62 96C32 96 15 84 16 64C17 50 27 44 25 33Z"
      />
      <Shape
        color="persimmon"
        d="M28 22C22 18 24 10 30 12C30 5 38 4 39 10C43 5 50 9 47 15C51 17 50 22 47 24C41 18 34 18 28 22Z"
      />
      <Shape
        color="persimmon"
        d="M27 36C22 39 21 47 26 48C31 48 32 42 31 37Z"
      />
      <Shape color="straw" d="M26 26L14 32L26 36Z" />
      <Dots at={[[35, 28]]} r={2} />
      <Shape
        color="straw"
        d="M48 60C58 54 80 54 92 62C92 70 86 74 82 73C80 80 72 82 68 79C62 83 46 76 48 60Z"
      />
      <Line d="M82 73C78 73 74 71 72 68M68 79C64 78 61 75 60 72M27 58C30 60 33 60 36 57M25 69C28 71 32 71 35 68" />
      <Oval color="paper" at={[31, 89]} size={[9.5, 12]} turn={-14} />
      <Oval color="paper" at={[80, 90]} size={[9.5, 12]} turn={12} />
      <Oval color="paper" at={[55, 88]} size={[9.8, 12.6]} />
      <Shape
        color="straw"
        d="M6 88C16 96 34 98 58 98S102 96 112 88C114 104 98 115 59 115S4 104 6 88Z"
      />
      <Cord
        color="soot"
        width={1.6}
        d="M17 101L34 106M30 110L52 103M50 109L72 106M68 103L88 108M86 104L102 99"
      />
      <Line d="M7 89L2 84M111 89L117 85" />
    </>
  );
}
