const OPENING = "「『（〈《〔";
const CLOSING = "」』）〉》〕";

export function firstSentences(text: string, count: number): string {
  let depth = 0;
  let found = 0;
  let index = 0;
  for (const char of text) {
    index += char.length;
    if (OPENING.includes(char)) depth += 1;
    else if (CLOSING.includes(char)) depth = Math.max(0, depth - 1);
    else if (char === "。" && depth === 0 && ++found === count)
      return text.slice(0, index);
  }
  return text;
}
