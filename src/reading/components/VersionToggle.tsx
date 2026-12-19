"use client";

import { useCallback, useEffect, useState } from "react";

export type VersionChoice = "classical" | "vernacular" | "parallel";

const STORAGE_KEY = "gosho.version";

const OPTIONS: { value: VersionChoice; label: string }[] = [
  { value: "classical", label: "文言" },
  { value: "vernacular", label: "白話" },
  { value: "parallel", label: "並列" },
];

function isVersionChoice(value: unknown): value is VersionChoice {
  return OPTIONS.some((option) => option.value === value);
}

function readStoredVersion(): VersionChoice | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isVersionChoice(stored) ? stored : null;
  } catch {
    return null;
  }
}

function storeVersion(version: VersionChoice): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, version);
  } catch {
    return;
  }
}

export function useStoredVersion(): [
  VersionChoice,
  (version: VersionChoice) => void,
] {
  const [version, setVersion] = useState<VersionChoice>("parallel");
  useEffect(() => {
    const stored = readStoredVersion();
    if (stored) setVersion(stored);
  }, []);
  const choose = useCallback((next: VersionChoice) => {
    setVersion(next);
    storeVersion(next);
  }, []);
  return [version, choose];
}

export function VersionToggle({
  value,
  onChange,
}: {
  value: VersionChoice;
  onChange: (version: VersionChoice) => void;
}) {
  return (
    <div
      role="group"
      aria-label="原文顯示方式"
      className="inline-flex rounded-full bg-muted p-0.5"
    >
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={
              selected
                ? "rounded-full bg-card px-3 py-1 text-sm font-medium text-foreground shadow-sm"
                : "rounded-full px-3 py-1 text-sm text-muted-foreground hover:text-foreground"
            }
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
