export type PageParagraph = { classical: string; vernacular: string };

const lines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""))
    .filter((line) => line.trim() !== "");

/**
 * Splits one page into paragraphs, each a classical line with the
 * vernacular line beside it. The site breaks both texts at the same places,
 * so they normally pair up line by line; when they do not, the page stays
 * one paragraph rather than mismatching the two.
 */
export function pageParagraphs(classical: string, vernacular: string): PageParagraph[] {
  const c = lines(classical);
  const v = lines(vernacular);
  if (c.length === 0 && v.length === 0) return [];
  if (c.length === v.length)
    return c.map((line, i) => ({ classical: line, vernacular: v[i]! }));
  return [{ classical: c.join("\n"), vernacular: v.join("\n") }];
}
