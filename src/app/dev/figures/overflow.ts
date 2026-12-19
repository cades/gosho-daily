const TOLERANCE = 1.5;

function isPainted(element: Element): boolean {
  const { backgroundColor, borderTopWidth } = getComputedStyle(element);
  return backgroundColor !== "rgba(0, 0, 0, 0)" || borderTopWidth !== "0px";
}

function paintedAncestors(element: Element, card: Element): Element[] {
  const ancestors: Element[] = [];
  for (
    let current: Element | null = element;
    current && current !== card;
    current = current.parentElement
  )
    if (isPainted(current)) ancestors.push(current);
  return [...ancestors, card];
}

function sticksOut(text: DOMRect, box: DOMRect): boolean {
  return (
    text.left < box.left - TOLERANCE ||
    text.right > box.right + TOLERANCE ||
    text.top < box.top - TOLERANCE ||
    text.bottom > box.bottom + TOLERANCE
  );
}

export function overflowingText(card: HTMLElement): string | null {
  const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const {
      currentNode,
      currentNode: { parentElement, textContent },
    } = walker;
    if (!textContent?.trim() || !parentElement) continue;
    if (parentElement.closest(".sr-only")) continue;
    range.selectNodeContents(currentNode);
    const text = range.getBoundingClientRect();
    const boxes = paintedAncestors(parentElement, card);
    if (boxes.some((box) => sticksOut(text, box.getBoundingClientRect())))
      return textContent.slice(0, 20);
  }
  return null;
}
