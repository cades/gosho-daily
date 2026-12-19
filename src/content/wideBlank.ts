const WIDE_BLANK = /　{2,}/;

export function hasWideBlank(text: string): boolean {
  return WIDE_BLANK.test(text);
}
