export type StripPosition = {
  scrollLeft: number;
  clientWidth: number;
  scrollWidth: number;
  cardOffsets: number[];
};

const END_TOLERANCE = 4;

export function activeCardIndex({
  scrollLeft,
  clientWidth,
  scrollWidth,
  cardOffsets,
}: StripPosition): number {
  const scrollable = scrollWidth - clientWidth;
  const atEnd =
    scrollable > END_TOLERANCE && scrollLeft >= scrollable - END_TOLERANCE;
  if (atEnd) return cardOffsets.length - 1;
  return cardOffsets.reduce(
    (nearest, offset, index) =>
      Math.abs(offset - scrollLeft) <
      Math.abs(cardOffsets[nearest]! - scrollLeft)
        ? index
        : nearest,
    0,
  );
}
