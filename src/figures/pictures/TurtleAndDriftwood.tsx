import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";

function Turtle() {
  return (
    <>
      <Shape
        color="straw"
        d="M58 72C71 64 66 44 74 32C82 21 101 21 106 32C110 42 103 49 93 49C86 51 88 64 84 80H56Z"
      />
      <Line d="M107 39.5C103 39 99 39.5 95 41" />
      <Dots at={[[94, 31]]} r={2.6} />
      <Shape color="leaf" d="M4 78C2 40 17 12 40 12C63 12 77 40 76 78Z" />
      <Line d="M28 29H51L60 49L51 68H28L19 49ZM28 29L22 19M51 29L58 19M60 49L74 53M19 49L5 53M28 68L25 78M51 68L55 78" />
    </>
  );
}

function Sea() {
  return (
    <>
      <Shape
        color="indigo"
        d="M3 74C9 68 15 68 20 73C26 78 32 78 38 73C44 68 50 68 56 73C62 78 68 78 74 73C80 68 86 68 92 73C98 78 106 78 111 72C115 69 117 71 117 75V108C117 113 114 116 109 116H11C6 116 3 113 3 108Z"
      />
      <Cord
        color="straw"
        width={2.6}
        d="M11 87C16 83 20 83 24 87C28 91 32 91 36 87M14 106C19 102 23 102 27 106C31 110 35 110 39 106M64 110C69 106 73 106 77 110C81 114 85 114 89 110"
      />
    </>
  );
}

function Driftwood() {
  return (
    <>
      <Shape
        color="earth"
        d="M50 79C66 76 88 79 106 76C115 75 118 81 117 89C116 98 111 102 103 101C86 100 70 104 51 102C41 101 41 81 50 79Z"
      />
      <Oval color="straw" at={[50, 90.5]} size={[6.4, 11.4]} turn={-4} />
      <Oval color="ink" at={[82, 88.5]} size={[13, 7]} />
      <Line d="M61 86H65M62 95H70M101 84H110M99 93H106" />
    </>
  );
}

export function TurtleAndDriftwood() {
  return (
    <>
      <Turtle />
      <Sea />
      <Driftwood />
    </>
  );
}
