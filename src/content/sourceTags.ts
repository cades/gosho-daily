export type SourceTag =
  | { kind: "page"; volume: number; firstPage: number; lastPage: number }
  | { kind: "dictionary"; headwords: string[] }
  | { kind: "inference" };

export type TaggedPiece =
  | { kind: "text"; text: string }
  | { kind: "tag"; raw: string; tag: SourceTag };

const TAG_PATTERN =
  /〔(?:(\d+):(\d+)(?:～(\d+))?|詞典：([^〕、]+(?:、[^〕、]+)*)|(推論))〕/g;

function tagFromMatch(match: RegExpExecArray): SourceTag {
  const [, volume, firstPage, lastPage, headwords] = match;
  if (volume !== undefined && firstPage !== undefined) {
    return {
      kind: "page",
      volume: Number(volume),
      firstPage: Number(firstPage),
      lastPage: Number(lastPage ?? firstPage),
    };
  }
  if (headwords !== undefined)
    return { kind: "dictionary", headwords: headwords.split("、") };
  return { kind: "inference" };
}

export function splitSourceTags(text: string): TaggedPiece[] {
  const pieces: TaggedPiece[] = [];
  let cursor = 0;
  for (const match of text.matchAll(new RegExp(TAG_PATTERN))) {
    if (match.index > cursor)
      pieces.push({ kind: "text", text: text.slice(cursor, match.index) });
    pieces.push({ kind: "tag", raw: match[0], tag: tagFromMatch(match) });
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length)
    pieces.push({ kind: "text", text: text.slice(cursor) });
  return pieces;
}

export function stripSourceTags(text: string): string {
  return text.replace(TAG_PATTERN, "");
}

export function citedHeadwords(texts: string[]): string[] {
  return texts.flatMap((text) =>
    splitSourceTags(text).flatMap((piece) =>
      piece.kind === "tag" && piece.tag.kind === "dictionary"
        ? piece.tag.headwords
        : [],
    ),
  );
}
