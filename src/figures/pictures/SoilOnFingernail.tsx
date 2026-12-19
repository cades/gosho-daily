import { Dots, Line, Shape } from "../gifts/shapes";

function PointingHand() {
  return (
    <>
      <Shape
        color="straw"
        d="M26 48C38 38 52 38 64 45C76 50 88 48 100 49C114 51 120 62 115 72C111 79 100 79 88 79L76 80C84 84 83 96 73 96C75 105 65 110 57 106C47 110 34 106 24 100Z"
      />
      <Line d="M73 96C66 97 60 96 56 93M57 106C52 106 47 104 45 101" />
      <Shape
        color="straw"
        d="M28 84C36 70 50 66 66 69C77 70 79 82 69 84C58 85 51 88 46 96"
      />
      <Line d="M67 56C68 59 68 62 67 65M72 57C73 60 73 63 72 66" />
    </>
  );
}

function NailWithSoil() {
  return (
    <>
      <Shape
        color="paper"
        d="M79 59C75 50 85 46 98 48C110 49 118 55 115 63C111 71 86 71 79 59Z"
      />
      <Shape
        color="earth"
        d="M85 57C83 53 86 50 89 49C90 44 95 42 98 43C102 41 106 44 106 48C110 49 111 53 109 57C105 62 89 62 85 57Z"
      />
      <Dots
        at={[
          [92, 54],
          [99, 49],
          [103, 55],
        ]}
        r={1.5}
      />
    </>
  );
}

function Sleeve() {
  return (
    <>
      <Shape
        color="indigo"
        d="M2 42L27 36C34 54 35 84 30 106L2 112C4 90 4 64 2 42Z"
      />
      <Line d="M19 38C26 56 27 86 22 108" />
    </>
  );
}

export function SoilOnFingernail() {
  return (
    <g transform="translate(0 -11)">
      <PointingHand />
      <NailWithSoil />
      <Sleeve />
    </g>
  );
}
