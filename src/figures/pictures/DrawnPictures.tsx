"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";

import type { PictureDrawing } from "~/gosho-db/content";

export type DrawnPicturesValue = Partial<Record<PictureDrawing, ReactNode>>;

const DrawnPicturesContext = createContext<DrawnPicturesValue | null>(null);

export function useDrawnPictures(): DrawnPicturesValue {
  const value = useContext(DrawnPicturesContext);
  if (!value)
    throw new Error("useDrawnPictures must be used inside DrawnPictures");
  return value;
}

export function DrawnPictures({
  pictures,
  children,
}: {
  pictures: DrawnPicturesValue;
  children: ReactNode;
}) {
  return (
    <DrawnPicturesContext.Provider value={pictures}>
      {children}
    </DrawnPicturesContext.Provider>
  );
}
