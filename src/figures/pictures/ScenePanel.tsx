import type { ComponentProps } from "react";

import { Shape } from "../gifts/shapes";

export function ScenePanel({
  color,
}: {
  color: ComponentProps<typeof Shape>["color"];
}) {
  return (
    <Shape
      color={color}
      d="M18 4H102Q116 4 116 18V102Q116 116 102 116H18Q4 116 4 102V18Q4 4 18 4Z"
    />
  );
}
