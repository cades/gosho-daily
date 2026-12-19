import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  new URL("../app/globals.css", import.meta.url),
  "utf8",
);

function readTokens(block: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const match of block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)) {
    tokens[match[1]] = match[2].toLowerCase();
  }
  return tokens;
}

const darkStart = css.indexOf("@media (prefers-color-scheme: dark)");
const palettes: Record<"light" | "dark", Record<string, string>> = {
  light: readTokens(css.slice(0, darkStart)),
  dark: readTokens(css.slice(darkStart)),
};

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("gosho palette", () => {
  it("uses the spec palette", () => {
    expect(palettes.light).toMatchObject({
      background: "#f4eee2",
      "ring-xin": "#c0432c",
      "ring-xing": "#cf9425",
      "ring-xue": "#3f5f8a",
    });
    expect(palettes.dark).toMatchObject({
      background: "#1b1814",
      "ring-xue": "#7f9fd0",
    });
  });

  it.each(["light", "dark"] as const)("keeps text readable in %s", (mode) => {
    const p = palettes[mode];
    const pairs = [
      ["foreground", "background"],
      ["foreground", "card"],
      ["muted-foreground", "background"],
      ["muted-foreground", "card"],
      ["on-ring", "ring-xue"],
      ["accent-foreground", "accent"],
      ["accent", "background"],
      ["accent", "card"],
      ["accent", "nav"],
      ["accent", "muted"],
      ["warning", "background"],
      ["warning", "card"],
      ["success", "background"],
      ["success", "card"],
      ["muted-foreground", "muted"],
      ["foreground", "figure-fill"],
      ["background", "foreground"],
      ["paper-ink", "paper"],
      ["book-slip-ink", "book-slip"],
      ["on-stay-gold", "stay-gold"],
      ["on-stay-blue", "stay-blue"],
      ["on-stay-green", "stay-green"],
    ];
    for (const [fg, bg] of pairs) {
      expect(p[fg], `${mode} ${fg}`).toBeDefined();
      expect(p[bg], `${mode} ${bg}`).toBeDefined();
      expect(
        contrast(p[fg], p[bg]),
        `${mode} ${fg}/${bg}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
});
