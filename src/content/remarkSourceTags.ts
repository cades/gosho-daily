import type { Parent, PhrasingContent, Root, Text } from "mdast";
import type { Plugin } from "unified";
import { SKIP, visit } from "unist-util-visit";

import { splitSourceTags } from "./sourceTags";

function sourceTagNode(raw: string): PhrasingContent {
  return {
    type: "sourceTag",
    data: { hName: "source-tag", hProperties: { "data-raw": raw } },
    children: [{ type: "text", value: raw }],
  } as unknown as PhrasingContent;
}

const CLOSING_PUNCTUATION = /^[。，、；：！？」』）〉》]+/;

function onOneLine(children: PhrasingContent[]): PhrasingContent {
  return {
    type: "oneLine",
    data: { hName: "span", hProperties: { className: "whitespace-nowrap" } },
    children,
  } as unknown as PhrasingContent;
}

function textNode(value: string): Text {
  return { type: "text", value };
}

function tagWithText(raw: string, following: string): PhrasingContent[] {
  const tag = sourceTagNode(raw);
  const punctuation = CLOSING_PUNCTUATION.exec(following)?.[0];
  if (!punctuation) return following ? [tag, textNode(following)] : [tag];
  const rest = following.slice(punctuation.length);
  return [
    onOneLine([tag, textNode(punctuation)]),
    ...(rest ? [textNode(rest)] : []),
  ];
}

export const remarkSourceTags: Plugin<[], Root> = () => (tree) => {
  visit(tree, "text", (node: Text, index, parent: Parent | undefined) => {
    if (!parent || index === undefined) return;
    const pieces = splitSourceTags(node.value);
    if (!pieces.some((piece) => piece.kind === "tag")) return;
    const replacement = pieces.flatMap((piece, position) => {
      const next = pieces[position + 1];
      if (piece.kind === "tag")
        return tagWithText(piece.raw, next?.kind === "text" ? next.text : "");
      return position === 0 ? [textNode(piece.text)] : [];
    });
    parent.children.splice(index, 1, ...replacement);
    return [SKIP, index + replacement.length];
  });
};
