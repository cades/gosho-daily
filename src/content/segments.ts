export type Mark =
  | { kind: "term"; headword: string; start: number; end: number }
  | { kind: "sutra"; index: number; start: number; end: number };

export type Segment = { text: string; term?: string; sutraIndex?: number };

export function segmentText(text: string, marks: Mark[]): Segment[] {
  const valid = marks.filter(
    (mark) =>
      Number.isInteger(mark.start) &&
      Number.isInteger(mark.end) &&
      mark.start >= 0 &&
      mark.start < mark.end &&
      mark.end <= text.length,
  );
  const cuts = [
    ...new Set([
      0,
      text.length,
      ...valid.flatMap((mark) => [mark.start, mark.end]),
    ]),
  ].sort((a, b) => a - b);
  const segments: Segment[] = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const start = cuts[i]!;
    const end = cuts[i + 1]!;
    const covering = valid.filter(
      (mark) => mark.start <= start && end <= mark.end,
    );
    const term = covering.find((mark) => mark.kind === "term");
    const sutra = covering.find((mark) => mark.kind === "sutra");
    segments.push({
      text: text.slice(start, end),
      ...(sutra ? { sutraIndex: sutra.index } : {}),
      ...(term ? { term: term.headword } : {}),
    });
  }
  return segments;
}
