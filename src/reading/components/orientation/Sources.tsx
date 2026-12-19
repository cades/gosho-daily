const DICTIONARY = /^大詞典(「.+」)$/;

function joinSources(sources: string[]): string {
  const entries = sources.flatMap((s) => DICTIONARY.exec(s)?.[1] ?? []);
  const others = sources.filter((s) => !DICTIONARY.test(s));
  return [entries.length > 0 ? `大詞典${entries.join("")}` : "", ...others]
    .filter(Boolean)
    .join("；");
}

export function Sources({ sources }: { sources: string[] }) {
  if (sources.length === 0) return null;
  return (
    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
      出處：{joinSources(sources)}
    </p>
  );
}
