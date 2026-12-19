import { Cord, Dots, Line, Oval, Shape } from "../gifts/shapes";
import { LionFace, LionTail, Mane } from "./LionAndFox";

const HEAD_STROKE = 2.2;

function Haunches() {
  return (
    <>
      <Shape
        color="straw"
        d="M74 62C56 54 28 56 16 72C8 83 7 98 11 106C14 111 18 113 24 113H84Z"
      />
      <Line d="M26 92C32 78 52 80 54 95C54 101 51 103 47 104H58C65 104 65 113 58 113" />
    </>
  );
}

function SleepingFace() {
  return (
    <>
      <Shape
        color="straw"
        d="M60 22C72 14 83 16 89 23C97 22 108 25 109 32C111 42 110 52 102 57C93 64 78 67 66 63C54 58 47 50 48 40C49 31 53 25 60 22Z"
      />
      <Shape
        color="ink"
        d="M100 23C106 22 111 26 109 31C105 32 101 29 100 23Z"
      />
      <Line d="M108 33C106 42 98 48 88 46M72 36C75 41 83 41 86 36" />
      <Dots
        at={[
          [94, 35],
          [99, 37],
          [93, 40],
        ]}
      />
      <Oval color="straw" at={[57, 34]} size={[6.5, 7.5]} turn={-25} />
    </>
  );
}

function SleepingLion() {
  return (
    <>
      <Haunches />
      <g
        strokeWidth={HEAD_STROKE}
        transform="translate(33 24) rotate(14) scale(.8)"
      >
        <Mane />
        <SleepingFace />
      </g>
      <Shape
        color="straw"
        d="M62 99C74 94 90 96 106 96C116 96 116 113 106 113H66C56 113 54 103 62 99Z"
      />
      <Line d="M104 107V113M98 107V113" />
      <path d="M12 106C18 118 34 116 44 112" strokeWidth={8} />
      <Cord color="straw" width={4.4} d="M12 106C18 118 34 116 44 112" />
      <Shape
        color="earth"
        d="M40 106C48 100 58 102 64 110C58 118 46 120 39 117C42 113 42 110 40 106Z"
      />
    </>
  );
}

function AngeredLion() {
  return (
    <>
      <g transform="translate(-2 2)">
        <LionTail />
      </g>
      <Haunches />
      <Shape
        color="straw"
        d="M60 56L98 62C98 78 98 90 100 104H106C114 104 114 113 106 113H82C78 100 66 86 60 72Z"
      />
      <Line d="M84 84L86 113M99 108V113M105 108V113" />
      <g strokeWidth={HEAD_STROKE} transform="translate(28 1) scale(.8)">
        <Mane />
        <LionFace />
      </g>
    </>
  );
}

const POSES = { sleeping: SleepingLion, angered: AngeredLion } as const;

export function LyingLion({ mood }: { mood: keyof typeof POSES }) {
  const Lion = POSES[mood];
  return <Lion />;
}
