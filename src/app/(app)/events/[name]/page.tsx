import { EntityRoute } from "~/entities/EntityRoute";
import type { EntityRouteProps } from "~/entities/EntityRoute";

export default function EventPage(props: EntityRouteProps) {
  return <EntityRoute kind="event" params={props.params} />;
}
