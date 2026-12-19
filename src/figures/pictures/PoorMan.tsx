import { Cord, Line, Oval, Shape } from "../gifts/shapes";
import { CommonerHead } from "./Commoner";

type Point = [number, number];

function Torso({ headTilt }: { headTilt: number }) {
  return (
    <>
      <Shape
        color="indigo"
        d="M24 66C10 70 4 84 3 116H56L54 88C53 76 48 68 41 65Z"
      />
      <Line d="M41 66L46 84L44 116" />
      <g transform={`translate(0 12) rotate(${headTilt} 34 50)`}>
        <CommonerHead />
      </g>
      <Shape color="persimmon" d="M8 94L21 92L23 106L9 108Z" />
      <Line d="M12 90V95M18 89V94M6 99H10M20 98H25M13 105V110" />
    </>
  );
}

function RiceBale({ at: [x, y] }: { at: Point }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Shape color="earth" d="M4 0H42C48 4 48 15 42 19H4C-2 15 -2 4 4 0Z" />
      <Cord
        color="straw"
        width={2.6}
        d="M12 1.5V17.5M23 1.5V17.5M34 1.5V17.5"
      />
    </g>
  );
}

function Coin({ at: [x, y] }: { at: Point }) {
  return (
    <>
      <Oval color="straw" at={[x, y]} size={[8.5, 8.5]} />
      <Shape color="soot" d={`M${x - 2.4} ${y - 2.4}h4.8v4.8h-4.8Z`} />
    </>
  );
}

function NeighboursWealth() {
  return (
    <>
      <RiceBale at={[70, 3]} />
      <RiceBale at={[63, 22]} />
      <RiceBale at={[71, 41]} />
      <RiceBale at={[66, 60]} />
      <RiceBale at={[71, 79]} />
      <Coin at={[100, 70]} />
      <Coin at={[91, 85]} />
      <Coin at={[109, 85]} />
    </>
  );
}

function BambooFence() {
  return (
    <>
      <Shape color="leaf" d="M56 104H118V109H56Z" />
      {[60, 76, 92, 108].map((x) => (
        <Shape key={x} color="leaf" d={`M${x} 118V95L${x + 6} 91V118Z`} />
      ))}
    </>
  );
}

export function CountingNeighboursWealth() {
  return (
    <>
      <NeighboursWealth />
      <BambooFence />
      <Torso headTilt={-8} />
      <Shape
        color="straw"
        d="M54 88L57 72C57 66 61 63 66 64L82 56C87 54 90 59 86 62L72 70C77 71 77 76 73 76C75 80 73 83 69 83L66 94Z"
      />
      <Shape
        color="indigo"
        d="M22 82C22 73 32 71 38 78L47 91L53 80L70 88L62 108C58 115 48 115 43 109L26 93C23 90 22 86 22 82Z"
      />
    </>
  );
}

function EmptyPalm() {
  return (
    <>
      <Shape
        color="straw"
        d="M58 96L74 99C76 94 81 91 85 93C87 96 84 99 82 101C92 103 103 101 112 96C117 95 119 100 115 103C106 112 90 116 76 113L56 110Z"
      />
      <Shape color="indigo" d="M44 88L64 92L61 114L40 112Z" />
    </>
  );
}

function UpturnedPurse() {
  return (
    <>
      <Shape
        color="persimmon"
        d="M70 32C74 20 106 19 113 31C116 41 106 49 106 59L112 76C101 83 84 83 74 76L80 59C80 49 67 43 70 32Z"
      />
      <Oval color="soot" at={[93, 76]} size={[19, 5]} />
      <Line d="M89 37C91 45 92 49 90 56M102 35C99 43 98 49 99 56" />
      <Cord
        color="soot"
        width={2.6}
        d="M80 60H106M106 60C112 61 115 67 114 80M106 60C114 58 118.5 63 118 71"
      />
    </>
  );
}

export function EmptyPurse() {
  return (
    <>
      <EmptyPalm />
      <Torso headTilt={14} />
      <UpturnedPurse />
      <Shape
        color="straw"
        d="M59 80L64 44C66 34 74 27 80 29C84 31 83 35 79 36C84 38 82 43 78 43L73 84Z"
      />
      <Shape
        color="indigo"
        d="M22 82C22 73 32 71 38 78L48 89L55 72L76 79L64 104C58 112 48 112 43 106L26 93C23 90 22 86 22 82Z"
      />
    </>
  );
}
