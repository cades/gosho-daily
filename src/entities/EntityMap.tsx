import { chooseFrame } from "~/orientation/geo";
import { BaseMap } from "~/reading/components/orientation/BaseMap";
import {
  MarkLabel,
  Marker,
  labelPosition,
  markBoxes,
  placeOnMap,
} from "~/reading/components/orientation/mapMarks";
import type { MapMark } from "~/reading/components/orientation/mapMarks";

import type { EntityMapPlace } from "./load";

export function EntityMap({
  places,
  caption,
  label,
}: {
  places: EntityMapPlace[];
  caption: string;
  label: string;
}) {
  const frame = chooseFrame(places.map(({ lonLat }) => lonLat));
  const marks = places.map(
    ({ name, scale, lonLat }): MapMark => ({
      name,
      scale,
      label: name,
      sub: caption,
      emphasized: true,
      ...placeOnMap(frame, lonLat),
    }),
  );
  const placed = marks.map((mark) => ({
    mark,
    placement: labelPosition(mark, undefined, frame.width),
  }));
  return (
    <BaseMap
      frame={frame}
      marks={marks}
      taken={placed.flatMap(({ mark, placement }) =>
        markBoxes(mark, placement),
      )}
      label={label}
    >
      {marks.map((mark) => (
        <Marker key={mark.name} point={mark} />
      ))}
      {placed.map(({ mark, placement }) => (
        <MarkLabel key={mark.name} point={mark} placement={placement} />
      ))}
    </BaseMap>
  );
}
