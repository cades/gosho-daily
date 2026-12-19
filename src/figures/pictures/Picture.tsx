"use client";

import type { PictureDrawing } from "~/gosho-db/content";

import { useDrawnPictures } from "./DrawnPictures";

export function Picture({ drawing }: { drawing: PictureDrawing }) {
  const pictures = useDrawnPictures();
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 120"
      className="block w-full fill-none stroke-gift-ink"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {pictures[drawing]}
    </svg>
  );
}
