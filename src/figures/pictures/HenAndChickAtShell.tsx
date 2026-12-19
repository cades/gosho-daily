import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

function Hen() {
  return (
    <>
      <Shape
        color="persimmon"
        d="M20 20C13 17 13 8 20 9C19 2 29 1 31 7C36 2 44 6 42 12C47 14 46 20 43 23Z"
      />
      <Shape
        color="earth"
        d="M3 116C1 96 2 82 7 68C11 57 13 48 13 36C13 22 23 15 33 17C44 19 50 28 47 38C45 47 43 52 45 62C48 76 48 96 42 116Z"
      />
      <Shape color="straw" d="M44 25C52 29 58 38 60 49C52 48 44 45 40 39Z" />
      <Line d="M42.5 33C49 37 55 43 60 49" />
      <Shape
        color="persimmon"
        d="M39 41C33 43 31 52 36 55C42 57 45 50 43 43Z"
      />
      <Dots at={[[34, 29]]} r={2.6} />
      <Shape
        color="straw"
        d="M2.5 84C12 76 27 79 37 90C35 98 28 101 24 100C20 106 10 108 2 103Z"
      />
      <Line d="M24 100C20 99 17 97 15 94M12 70C15 73 19 73 22 70M26 64C29 67 33 67 36 64" />
    </>
  );
}

function ChickInsideShell() {
  return (
    <>
      <Oval color="paper" at={[82, 70]} size={[33, 41]} turn={-14} />
      <Oval color="soot" at={[83, 71]} size={[26.5, 34]} turn={-14} />
      <Shape
        color="straw"
        d="M67 55C71 45 85 43 92 51C96 56 96 61 95 65C106 72 109 87 100 96C91 104 76 101 71 91C67 83 69 76 73 71C67 67 65 61 67 55Z"
      />
      <Shape color="persimmon" d="M69 50L60 50L66 60Z" />
      <Dots at={[[77, 56]]} r={2.4} />
      <Shape color="straw" d="M84 76C92 73 101 78 101 86C94 91 85 87 84 76Z" />
    </>
  );
}

function CrackWhereBeaksMeet() {
  return (
    <>
      <Shape
        color="soot"
        d="M54 60L57 53L54 47L61 43L61 36L68 41L70 49L67 58L61 62Z"
      />
      <Line d="M63 38L70 37L71 31L78 32M55 59L58 66L52 71L55 78" />
    </>
  );
}

function Nest() {
  return (
    <>
      <Shape
        color="straw"
        d="M34 96C48 104 62 106 78 106S106 103 118 95C118 108 108 117 78 117S36 110 34 96Z"
      />
      <Cord
        color="soot"
        width={1.6}
        d="M45 105L60 112M58 115L78 109M76 114L98 111M92 107L104 112"
      />
    </>
  );
}

export function HenAndChickAtShell() {
  return (
    <>
      <ChickInsideShell />
      <CrackWhereBeaksMeet />
      <Hen />
      <Nest />
    </>
  );
}
