import { Cord, Oval, Shape } from "../gifts/shapes";

function Firewood() {
  return (
    <>
      <path d="M20 98L98 112" strokeWidth={15} />
      <Cord color="soot" width={11.4} d="M20 98L98 112" />
      <path d="M100 98L22 112" strokeWidth={15} />
      <Cord color="soot" width={11.4} d="M100 98L22 112" />
      <Oval color="straw" at={[20, 112]} size={[5, 6.4]} />
      <Oval color="straw" at={[100, 112]} size={[5, 6.4]} />
    </>
  );
}

export function Fire() {
  return (
    <>
      <Firewood />
      <Shape
        color="persimmon"
        d="M60 106C34 106 17 90 18 68C19 52 28 44 29 28C37 33 41 41 41 50C47 38 47 20 60 4C62 20 76 30 79 46C83 41 84 35 83 28C95 38 103 54 102 70C101 92 84 106 60 106Z"
      />
      <Shape
        color="straw"
        d="M60 106C42 106 32 95 33 81C34 70 42 66 44 58C49 61 51 65 51 70C56 62 55 50 61 42C64 52 73 58 75 70C78 68 80 64 80 60C87 68 89 76 88 84C86 97 77 106 60 106Z"
      />
      <Shape
        color="paper"
        d="M60 106C50 106 45 100 46 92C47 84 57 80 59 70C66 78 75 84 75 94C75 101 69 106 60 106Z"
      />
    </>
  );
}
