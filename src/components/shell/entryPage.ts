const STORAGE_KEY = "gosho.entry-page";

const KEEPS_HISTORY: ReadonlySet<string> = new Set(["reload", "back_forward"]);

function navigationType(): string | undefined {
  const [navigation] = performance.getEntriesByType(
    "navigation",
  ) as PerformanceNavigationTiming[];
  return navigation?.type;
}

export function rememberEntryPage(): void {
  try {
    const type = navigationType();
    const { sessionStorage, location } = window;
    if (type && KEEPS_HISTORY.has(type) && sessionStorage.getItem(STORAGE_KEY))
      return;
    sessionStorage.setItem(STORAGE_KEY, location.pathname);
  } catch {
    return;
  }
}

export function previousPageIsInApp(): boolean {
  try {
    const entry = window.sessionStorage.getItem(STORAGE_KEY);
    return entry !== null && entry !== window.location.pathname;
  } catch {
    return false;
  }
}
