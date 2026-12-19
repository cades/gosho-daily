"use client";

import { createContext, useContext } from "react";
import type { ReadingView } from "~/reading/load";

export type ReadingContextValue = Pick<ReadingView, "sutraQuotes" | "notes"> & {
  readingId: string;
  openSutra(index: number): void;
};

export const ReadingContext = createContext<ReadingContextValue | null>(null);

export function useReading(): ReadingContextValue {
  const value = useContext(ReadingContext);
  if (!value) throw new Error("useReading must be used inside ReadingView");
  return value;
}
