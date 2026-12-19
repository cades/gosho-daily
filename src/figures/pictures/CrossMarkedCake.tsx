import { Dots, Line, Oval, Shape } from "../gifts/shapes";

function BambooTray() {
  return (
    <>
      <Oval color="earth" at={[60, 90]} size={[56, 25]} />
      <Oval color="straw" at={[60, 86]} size={[48, 18]} />
      <Line d="M11 90L7 97M19 98L14 105M31 104L28 110M46 107L44 113M60 108V115M74 107L76 113M89 104L92 110M101 98L106 105M109 90L113 97" />
    </>
  );
}

function Bun() {
  return (
    <Shape
      color="paper"
      d="M60 9C63 6 70 6 77 8C96 13 108 30 108 48C108 51 107 53 106 55C109 60 108 66 105 73C98 89 82 97 65 97C63 97 61 96 60 94C59 96 57 97 55 97C38 97 22 89 15 73C12 66 11 60 14 55C13 53 12 51 12 48C12 30 24 13 43 8C50 6 57 6 60 9Z"
    />
  );
}

function CrossShapedSplit() {
  return (
    <>
      <Shape
        color="straw"
        d="M60 9C64 17 63 28 67 37C68 43 73 45 79 45C89 46 98 49 106 55C97 59 88 60 79 60C72 60 68 62 67 68C64 77 64 86 60 94C56 86 56 77 53 68C52 62 48 60 41 60C32 60 23 59 14 55C22 49 31 46 41 45C47 45 52 43 53 37C57 28 56 17 60 9Z"
      />
      <Dots
        color="earth"
        at={[
          [60, 34],
          [56, 50],
          [66, 54],
          [80, 53],
          [38, 53],
          [60, 72],
        ]}
        r={1.9}
      />
      <Line d="M74 18C84 21 92 28 95 36M24 76C29 83 36 87 43 89" />
    </>
  );
}

export function CrossMarkedCake() {
  return (
    <>
      <BambooTray />
      <Bun />
      <CrossShapedSplit />
    </>
  );
}
