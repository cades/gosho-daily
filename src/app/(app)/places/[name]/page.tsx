import { EntityRoute } from "~/entities/EntityRoute";
import type { EntityRouteProps } from "~/entities/EntityRoute";

export default function PlacePage(props: EntityRouteProps) {
  return <EntityRoute kind="place" params={props.params} />;
}
