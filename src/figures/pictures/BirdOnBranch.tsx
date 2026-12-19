import { Dots, Line, Oval, Shape } from "../gifts/shapes";

const BRANCHES = {
  whole: {
    trunkAndBranch:
      "M4 20H24C21 38 20 54 28 68C54 76 82 73 106 69C113 69 113 78 106 79C82 86 54 90 30 87C22 92 22 104 26 116H4Z",
    bark: "M42 80C50 82 58 81 64 80",
  },
  broken: {
    trunkAndBranch:
      "M4 20H24C21 38 20 54 28 68C38 71 48 73 58 73L52 77L65 80L53 83L59 88C48 89 38 88 30 87C22 92 22 104 26 116H4Z",
    bark: "M34 78C39 80 43 80 47 80",
  },
} as const;

function Canopy() {
  return (
    <>
      <Shape
        color="leaf"
        d="M8 31C0 26 1 9 13 9C18 1 32 2 36 8C44 0 60 3 62 13C72 15 74 29 65 33C62 41 50 42 46 36C41 43 29 42 25 36C19 40 10 38 8 31Z"
      />
      <Line d="M15 21C18 17 23 18 25 21M32 29C35 25 40 26 42 29M43 17C46 13 51 14 53 17" />
    </>
  );
}

function Tree({ branch }: { branch: keyof typeof BRANCHES }) {
  const { trunkAndBranch, bark } = BRANCHES[branch];
  return (
    <>
      <Shape color="soot" d={trunkAndBranch} />
      <Line d={`M12 46C10 56 13 64 11 74M17 84C14 92 16 100 14 108${bark}`} />
      <Canopy />
    </>
  );
}

function Leaf({ at: [x, y], turn }: { at: [number, number]; turn: number }) {
  return (
    <Shape
      color="leaf"
      transform={`translate(${x} ${y}) rotate(${turn})`}
      d="M0 0C-10 4 -10 16 0 23C10 16 10 4 0 0ZM0 2V16"
    />
  );
}

function TipLeaves() {
  return (
    <>
      <Leaf at={[84, 81]} turn={20} />
      <Leaf at={[104, 76]} turn={-32} />
      <Leaf at={[95, 80]} turn={-4} />
    </>
  );
}

function GreatBird() {
  return (
    <g transform="translate(6 -1) scale(.93)" strokeWidth={1.95}>
      <Shape
        color="straw"
        d="M60 26C44 38 36 58 42 76C48 88 70 90 82 80C96 68 98 48 92 28Z"
      />
      <Line d="M80 52C82 55 86 55 88 52M76 63C78 66 82 66 84 63M86 63C88 66 91 66 93 63M76 74C78 77 82 77 84 74" />
      <Shape
        color="earth"
        d="M58 32C38 40 28 64 26 114C34 117 41 114 43 107C49 109 53 103 55 96C64 93 75 78 77 62C78 46 70 32 58 32Z"
      />
      <Line d="M43 107C42 92 46 80 53 70M55 96C55 88 59 78 65 70M50 54C54 58 62 58 66 52" />
      <Shape
        color="earth"
        d="M55 36C50 18 60 5 76 5C92 6 100 18 97 34C94 44 88 40 85 46C80 40 76 48 72 43C68 46 59 44 55 36Z"
      />
      <Shape
        color="straw"
        d="M94 14C106 11 117 17 115 31C110 26 104 26 96 28Z"
      />
      <Oval color="paper" at={[85, 20]} size={[4.6, 4.6]} />
      <Dots at={[[86.4, 20.4]]} r={2.3} />
      <path d="M77 13L91 17" strokeWidth={2.8} />
      <Shape
        color="straw"
        d="M63 78C60 86 61 92 65 92C69 92 69 87 69 87C69 94 75 94 75 87C76 92 82 91 80 78C76 72 67 72 63 78Z"
      />
    </g>
  );
}

function FallenBranch() {
  return (
    <g transform="translate(5 0) rotate(27 62 80)">
      <TipLeaves />
      <Shape
        color="soot"
        d="M66 73C80 73 94 71 106 69C113 69 113 78 106 79C94 83 80 86 66 88L73 84L63 82L70 78Z"
      />
      <Line d="M80 79C86 79 91 78 95 77" />
    </g>
  );
}

function Wren() {
  return (
    <g transform="translate(8 8) scale(.8)" strokeWidth={2.2}>
      <Line d="M44 76V82M50 76V82" />
      <Shape color="soot" d="M36 66L27 51L35 49L42 60Z" />
      <Shape
        color="earth"
        d="M34 64C38 58 44 58 48 54C52 48 62 50 63 58C64 70 56 78 47 78C39 78 34 72 34 64Z"
      />
      <Shape color="straw" d="M62 54L70 56L63 60Z" />
      <Dots at={[[57, 56]]} r={1.8} />
      <Oval color="straw" at={[45, 67]} size={[7, 4.6]} turn={20} />
    </g>
  );
}

function GreatBirdOnWholeBranch() {
  return (
    <>
      <TipLeaves />
      <Tree branch="whole" />
      <GreatBird />
    </>
  );
}

function WrenOnBrokenBranch() {
  return (
    <>
      <Tree branch="broken" />
      <FallenBranch />
      <Wren />
    </>
  );
}

const BIRDS = {
  great: GreatBirdOnWholeBranch,
  wren: WrenOnBrokenBranch,
} as const;

export function BirdOnBranch({ bird }: { bird: keyof typeof BIRDS }) {
  const Bird = BIRDS[bird];
  return <Bird />;
}
