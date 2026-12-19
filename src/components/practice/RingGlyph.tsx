const GLYPHS = {
  xin: { text: "信", color: "text-ring-xin" },
  xing: { text: "行", color: "text-ring-xing-text" },
  xue: { text: "學", color: "text-ring-xue" },
} as const;

export function RingGlyph({ ring }: { ring: keyof typeof GLYPHS }) {
  const { text, color } = GLYPHS[ring];
  return (
    <span
      aria-hidden="true"
      className={`shrink-0 font-serif text-xl font-bold leading-none ${color}`}
    >
      {text}
    </span>
  );
}
