const STORAGE_KEY = "gosho.deck-place";

export type DeckName = "background" | "reading";
export type DeckPlace = { cardIndex: number; expanded: boolean };

type StoredPlace = DeckPlace & { readingId: string };

function storageKey(deck: DeckName): string {
  return `${STORAGE_KEY}.${deck}`;
}

export function saveDeckPlace(
  deck: DeckName,
  readingId: string,
  place: DeckPlace,
): void {
  try {
    const stored: StoredPlace = { readingId, ...place };
    window.sessionStorage.setItem(storageKey(deck), JSON.stringify(stored));
  } catch {
    return;
  }
}

export function takeDeckPlace(
  deck: DeckName,
  readingId: string,
): DeckPlace | null {
  try {
    const stored = JSON.parse(
      window.sessionStorage.getItem(storageKey(deck)) ?? "null",
    ) as StoredPlace | null;
    if (stored?.readingId !== readingId) return null;
    window.sessionStorage.removeItem(storageKey(deck));
    return stored;
  } catch {
    return null;
  }
}
