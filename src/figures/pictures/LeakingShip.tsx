import { Cord, Dots, Line, Shape } from "../gifts/shapes";

function Sail() {
  return (
    <>
      <path d="M60 4V66" strokeWidth={7} />
      <Cord color="soot" width={3.4} d="M60 4V66" />
      <Shape
        color="straw"
        d="M25 9H95C91 20 91 32 95 43H25C29 32 29 20 25 9Z"
      />
      <Line d="M43 9C46 20 46 32 43 43M77 9C74 20 74 32 77 43M28 20H92M28 32H92" />
    </>
  );
}

function BilgeWater() {
  return (
    <>
      <Shape
        color="indigo"
        d="M11 65C17 60 23 60 29 64C35 68 42 68 48 64C54 60 64 60 70 64C76 68 84 68 90 64C96 60 103 60 109 65L90 82H30Z"
      />
      <Cord
        color="straw"
        width={2.4}
        d="M34 72C37 70 40 70 43 72M76 72C79 70 82 70 85 72"
      />
    </>
  );
}

function Hull() {
  return (
    <>
      <Shape
        color="soot"
        d="M5 49C30 57 90 57 115 49C113 62 104 74 92 80H28C16 74 7 62 5 49Z"
      />
      <BilgeWater />
      <Shape
        color="earth"
        d="M3 49C3 45 8 45 9 49C14 68 32 77 60 77C88 77 106 68 111 49C112 45 117 45 117 49C118 76 108 96 96 106H24C12 96 2 76 3 49Z"
      />
      <Line d="M7 69C24 88 96 88 113 69M14 86C32 98 88 98 106 86M50 85L42 84M69 89L77 91" />
      <Dots
        at={[
          [14, 69],
          [32, 80],
          [88, 80],
          [106, 69],
          [28, 88],
          [92, 88],
        ]}
        r={1.6}
      />
    </>
  );
}

function Crack() {
  return (
    <Shape
      color="indigo"
      d="M55 77L50 85L58 90L51 97L58 110H66L61 98L69 89L60 84L64 77Z"
    />
  );
}

export function Sea() {
  return (
    <>
      <Shape
        color="indigo"
        d="M3 99C9 94 15 94 20 99C26 104 32 104 38 99C44 94 50 94 56 99C62 104 68 104 74 99C80 94 86 94 92 99C98 104 106 104 111 98C115 95 117 97 117 101V111C117 114 115 116 112 116H8C5 116 3 114 3 111Z"
      />
      <Cord
        color="straw"
        width={2.6}
        d="M22 110C26 107 30 107 34 110M56 111C60 108 64 108 68 111M88 110C92 107 96 107 100 110"
      />
    </>
  );
}

export function LeakingShip() {
  return (
    <>
      <Sail />
      <Hull />
      <Crack />
      <Sea />
    </>
  );
}
