// Adapted from sgi-sources (MIT, https://github.com/cades/sgi-sources).
import { HTMLElement, type Node, NodeType, parse } from "node-html-parser";

export { HTMLElement, parse };

const BLOCK_TAGS = new Set([
  "P",
  "DIV",
  "LI",
  "TR",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "BLOCKQUOTE",
  "TABLE",
]);

function collectText(node: Node, out: string[]) {
  if (node.nodeType === NodeType.TEXT_NODE) {
    out.push(node.text.replace(/[ \t\r\n ]+/g, " "));
    return;
  }
  if (!(node instanceof HTMLElement)) return;
  if (node.tagName === "BR") {
    out.push("\n");
    return;
  }
  if (node.tagName === "SCRIPT" || node.tagName === "STYLE") return;
  const isBlock = BLOCK_TAGS.has(node.tagName);
  if (isBlock) out.push("\n");
  for (const child of node.childNodes) collectText(child, out);
  if (isBlock) out.push("\n");
}

/** Readable text: <br> and block elements become line breaks, HTML whitespace collapses, full-width spaces stay. */
export function textOf(element: HTMLElement | null | undefined): string {
  if (!element) return "";
  const parts: string[] = [];
  collectText(element, parts);
  return parts
    .join("")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const inlineText = (element: HTMLElement | null | undefined) =>
  textOf(element).replace(/\s*\n\s*/g, " ");

export const dashToNull = (value: string) =>
  value === "" || value === "-" ? null : value;
