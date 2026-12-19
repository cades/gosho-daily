import { describe, expect, it } from "vitest";

import { activeCardIndex } from "./activeCard";

const GAP = 12;

function strip(cards: number, cardWidth: number, clientWidth: number) {
  const step = cardWidth + GAP;
  const padding = (clientWidth >= 640 ? 24 : 16) * 2;
  const scrollWidth = Math.max(clientWidth, cards * step - GAP + padding);
  const maxScroll = scrollWidth - clientWidth;
  return {
    step,
    maxScroll,
    at: (scrollLeft: number) =>
      activeCardIndex({
        scrollLeft: Math.min(scrollLeft, maxScroll),
        clientWidth,
        scrollWidth,
        cardOffsets: Array.from({ length: cards }, (_, i) => i * step),
      }),
  };
}

describe.each([2, 6, 11])("a deck of %i cards", (cards) => {
  it("follows every card on a phone", () => {
    const phone = strip(cards, 342, 390);
    const reached = Array.from({ length: cards }, (_, i) =>
      phone.at(i * phone.step),
    );
    expect(reached).toEqual(Array.from({ length: cards }, (_, i) => i));
  });

  it("stays on the nearest card while a swipe is under way", () => {
    const phone = strip(cards, 342, 390);
    expect(phone.at(phone.step * 0.4)).toBe(0);
    expect(phone.at(phone.step * 0.6)).toBe(1);
  });
});

it.each([6, 11])(
  "reaches the last of %i cards on a wide screen that shows two at once",
  (cards) => {
    const desktop = strip(cards, 354, 768);
    expect(desktop.at(0)).toBe(0);
    expect(desktop.at(desktop.maxScroll)).toBe(cards - 1);
  },
);

it("stays on the first card when both cards fit without scrolling", () => {
  expect(strip(2, 354, 1024).at(0)).toBe(0);
});
