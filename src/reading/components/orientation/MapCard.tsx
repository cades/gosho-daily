import type { OrientationCard } from "~/orientation/build";

import { MapSvg } from "./MapSvg";
import { Sources } from "./Sources";

type MapCardData = Extract<OrientationCard, { kind: "map" }>;

export function MapCard({ card }: { card: MapCardData }) {
  return (
    <div className="mt-3">
      <MapSvg card={card} />
      <Sources sources={card.sources} />
    </div>
  );
}
