import { EntityRoute } from "~/entities/EntityRoute";
import type { EntityRouteProps } from "~/entities/EntityRoute";

export default function PersonPage(props: EntityRouteProps) {
  return <EntityRoute kind="person" params={props.params} />;
}
