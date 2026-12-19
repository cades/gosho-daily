import { Cord, Dots, Line, Shape } from "../gifts/shapes";

function Cliffs() {
  return (
    <>
      <Shape
        color="soot"
        d="M4 20C3 9 9 4 16 6C23 3 29 8 28 16C32 25 26 36 29 46C32 56 25 64 28 76V110H8C3 110 4 102 4 96C2 84 6 78 4 66C2 52 5 38 4 20Z"
      />
      <Shape
        color="soot"
        d="M116 23C117 14 111 10 104 11C97 8 90 12 92 20C87 30 93 42 90 52C87 62 94 70 91 80V110H112C117 110 116 102 116 96C118 86 114 78 116 68C118 54 114 42 116 23Z"
      />
      <Line d="M12 19C18 22 16 30 21 33M5 60C11 59 14 63 15 70M19 82C15 87 16 92 12 95M108 26C103 30 105 36 101 40M115 64C109 64 107 69 106 75M101 88C105 91 104 96 109 98" />
    </>
  );
}

function FallingWater() {
  return (
    <>
      <Shape color="indigo" d="M25 19C36 12 84 12 95 19V110H25Z" />
      <Cord
        color="straw"
        width={2.6}
        d="M35 23V38M35 76V90M45 20V34M56 18V26M68 19V28M78 20V34M87 25V52M78 76V90M87 64V88"
      />
    </>
  );
}

function Spray() {
  return (
    <>
      <Shape
        color="paper"
        d="M9 116C2 113 3 104 11 104C11 95 23 93 27 100C31 92 43 94 46 103C51 97 67 97 72 103C75 93 88 92 91 100C96 93 109 95 109 104C117 104 118 113 111 116Z"
      />
      <Line d="M18 108C22 105 27 106 29 110M54 109C57 106 62 106 65 109M90 110C93 106 99 106 102 109" />
    </>
  );
}

function Carp() {
  return (
    <g transform="translate(1 8)">
      <Shape
        color="persimmon"
        d="M57 80C50 88 38 88 29 100C39 106 52 105 60 96C67 106 79 109 91 104C86 91 72 89 65 80Z"
      />
      <Shape
        color="persimmon"
        d="M43 38C33 38 25 48 27 64C32 62 37 64 41 69Z"
      />
      <Shape
        color="persimmon"
        d="M86 26C91 32 88 43 81 49C71 57 65 70 67 86C63 90 55 90 52 86C37 69 35 49 46 36C56 25 72 18 86 26Z"
      />
      <Shape
        color="straw"
        d="M89 37C87 42 85 46 81 49C71 57 65 70 67 86C61 77 57 64 65 53C71 45 80 45 89 37Z"
      />
      <Line d="M54 94L46 98M65 94L75 99M58 28C65 34 67 43 63 52M47 49C51 46 56 48 57 53M42 59C47 56 52 59 53 64M47 71C51 68 56 70 57 75" />
      <Shape
        color="persimmon"
        d="M68 60C79 57 88 64 89 76C79 76 71 71 67 66Z"
      />
      <Dots at={[[75, 33]]} r={2.6} />
      <Cord
        color="straw"
        d="M89 30C95 29 98 24 97 18M89 35C95 37 101 35 102 29"
      />
    </g>
  );
}

const BODY =
  "M72.3 99.3C82 96 88 90.5 86 82C82 66 41 72 40 54C39 43 54 42 60 32";
const ARM = "M80 74C86 64 92 64 99 62";
const CLAWS = "M99 62L109 63M99 62L107 55M99 62L101 52";
const ANTLERS =
  "M66 16C62 11 61 7 62 4M62 10C58 10 55 8 53 5M76 14C75 9 78 5 82 4M77 10C82 11 86 9 88 7";

function DragonHead() {
  return (
    <>
      <Shape
        color="leaf"
        d="M66 13C56 7 44 9 39 16C45 16 48 19 48 22C40 22 34 28 34 35C41 31 46 33 49 36C44 40 43 47 46 52C54 47 66 52 74 44Z"
      />
      <path d={ANTLERS} strokeWidth={6} />
      <Cord color="straw" width={2.6} d={ANTLERS} />
      <Shape color="straw" d="M62 34C62 45 72 50 82 47C90 47 96 43 97 35Z" />
      <Shape
        color="persimmon"
        d="M56 24C58 13 71 10 80 15C85 20 95 16 102 20C110 25 108 35 99 35C91 34 86 36 82 37C74 42 59 39 56 24Z"
      />
      <Line d="M100 25C101 24 103 24 104 26M70 18C73 14 79 15 81 19" />
      <Dots at={[[77, 24]]} r={2.6} />
      <Cord
        color="straw"
        d="M103 34C110 37 107 45 113 49M94 38C96 43 92 46 94 51"
      />
    </>
  );
}

function Dragon() {
  return (
    <>
      <Shape
        color="leaf"
        d="M32 44L22 46L29 54L21 61L32 64L33 74L44 70ZM90 72L102 78L94 84L101 92L90 93L89 103L78 98ZM36 94C30 86 20 84 12 88C16 90 18 93 18 95C11 95 6 99 4 105C10 103 14 105 16 107C15 110 16 113 18 115C23 109 30 106 37 105Z"
      />
      <path d={`${ARM}${CLAWS}`} strokeWidth={9} />
      <Cord color="straw" width={4} d={CLAWS} />
      <Cord color="persimmon" width={5.4} d={ARM} />
      <path d={BODY} strokeWidth={21} />
      <Cord color="persimmon" width={17.4} d={BODY} />
      <Shape
        color="persimmon"
        d="M69.2 90.1C54 95 42 97 26 98C40 110 60 113.5 75.3 108.4"
      />
      <Line d="M46 58C49 55 49 51 46 48M58 69C62 67 63 63 61 60M74 78C79 78 82 75 82 71M78 91C80 87 79 83 75 81" />
      <DragonHead />
    </>
  );
}

const CLIMBERS = { carp: Carp, dragon: Dragon } as const;

export function DragonGate({ climber }: { climber: keyof typeof CLIMBERS }) {
  const Climber = CLIMBERS[climber];
  return (
    <>
      <FallingWater />
      <Cliffs />
      <Spray />
      <Climber />
    </>
  );
}
