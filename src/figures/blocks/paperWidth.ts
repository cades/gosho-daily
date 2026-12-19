import type { FigureBlockOf } from "~/gosho-db/content";

type Letter = FigureBlockOf<"letter">;

const CHARACTERS_AT_FULL_SIZE = 80;

const PAPER_CLASSES = {
  160: "w-40",
  192: "w-48",
  224: "w-56",
  256: "w-64",
} as const;

export type PaperWidth = keyof typeof PAPER_CLASSES;

const WIDEST_PAPER: PaperWidth = 256;
const PAPER_WIDTHS: PaperWidth[] = [160, 192, 224, WIDEST_PAPER];
const PADDING = 24;
const QUOTE = {
  large: { charactersPerColumn: 9.5, column: 29.6 },
  small: { charactersPerColumn: 10.5, column: 24 },
};
const SMALL_PRINT = { charactersPerColumn: 13, column: 20.4 };
const MISSING = { charactersPerColumn: 12, column: 14.4 };
const AROUND_MISSING = 26;

export function isSmallPrint({
  quote,
  signature,
  address,
  missing,
}: Letter): boolean {
  const written = [quote, signature, address, missing].join("");
  return written.length > CHARACTERS_AT_FULL_SIZE;
}

function columns(
  text: string | null,
  { charactersPerColumn, column }: typeof SMALL_PRINT,
): number {
  return Math.ceil((text?.length ?? 0) / charactersPerColumn) * column;
}

// WebKit gives vertical text the wrong automatic width, so the paper comes in fixed sizes.
// They hold the quote only without `text-pretty`, which makes WebKit end columns early.
export function paperWidth(letter: Letter): PaperWidth {
  const { quote, signature, address, missing } = letter;
  const needed =
    PADDING +
    columns(quote, isSmallPrint(letter) ? QUOTE.small : QUOTE.large) +
    columns(signature, SMALL_PRINT) +
    columns(address, SMALL_PRINT) +
    columns(missing, MISSING) +
    (missing ? AROUND_MISSING : 0);
  return PAPER_WIDTHS.find((width) => width >= needed) ?? WIDEST_PAPER;
}

export function paperWidthClass(width: PaperWidth): string {
  return PAPER_CLASSES[width];
}
