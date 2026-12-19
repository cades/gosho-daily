export function completedParagraphSet(
  completions: { paragraphIds: string[] }[],
): Set<string> {
  return new Set(completions.flatMap((c) => c.paragraphIds));
}

export function isCovered(
  paragraphIds: readonly string[],
  done: ReadonlySet<string>,
): boolean {
  return paragraphIds.length > 0 && paragraphIds.every((id) => done.has(id));
}
