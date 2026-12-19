import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

function Dust() {
  return (
    <>
      <Shape
        color="straw"
        d="M4 113C0 104 8 98 14 102C16 94 28 94 30 102C38 100 42 108 38 113Z"
      />
      <Shape
        color="straw"
        d="M82 113C80 106 88 102 92 105C96 98 108 100 108 107C114 106 117 110 115 113Z"
      />
    </>
  );
}

function Body() {
  return (
    <>
      <Shape
        color="soot"
        d="M66 80L70 113H86L82 82ZM42 82L52 99L46 113H61L66 97L62 80Z"
      />
      <path d="M14 56C6 62 6 72 10 80" strokeWidth={5.6} />
      <Cord color="soot" width={2.4} d="M14 56C6 62 6 72 10 80" />
      <Shape
        color="soot"
        d="M12 58C13 38 36 27 60 30C80 32 88 46 88 62L108 78C115 84 107 98 99 94L78 84C66 89 54 89 46 86L40 97L34 113H16C15 106 19 100 21 92C15 82 11 72 12 58Z"
      />
      <Line d="M101 94C102 89 106 84 111 83M18 113C19 109 31 109 32 113" />
    </>
  );
}

function Head() {
  return (
    <>
      <Shape color="persimmon" d="M90 46L104 46C104 56 100 64 92 66L84 58Z" />
      <Shape
        color="soot"
        d="M68 42C67 25 82 15 94 21C101 24 104 20 102 13C100 4 112 1 117 8C119 12 116 16 112 14C116 28 113 44 100 48C94 49 91 52 92 58C93 64 90 69 84 68C74 66 69 54 68 42Z"
      />
      <Line d="M103 22C106 23 109 22 112 20M102 30C106 32 110 31 113 29M100 38C104 40 108 40 111 38" />
      <Shape
        color="paper"
        d="M91 44C96 54 108 55 116 44C117 56 108 64 98 61C91 59 87 52 86 47Z"
      />
      <Oval color="paper" at={[89, 33]} size={[4, 4]} />
      <Dots at={[[90.4, 33.6]]} r={1.9} />
      <path d="M82 26L95 31" strokeWidth={2.8} />
      <Shape
        color="earth"
        d="M78 30C66 16 46 20 42 36C39 50 48 68 60 70C64 62 76 58 78 46C79 40 80 34 78 30Z"
      />
      <Line d="M70 34C62 28 52 32 51 42C50 50 54 57 58 60" />
    </>
  );
}

export function MadElephant() {
  return (
    <>
      <Dust />
      <Body />
      <Head />
    </>
  );
}
