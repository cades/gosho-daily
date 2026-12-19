import { notFound } from "next/navigation";
import { requireMember } from "~/auth/requireMember";
import { decodeSegment, entityHref } from "~/content/labels";
import { db } from "~/db";
import { DrawnPictures } from "~/figures/pictures/DrawnPictures";
import { picturesInBlocks } from "~/figures/pictures/picturesInBlocks";

import type { EntityKind } from "~/gosho-db/content";

import { EntityPageView } from "./EntityPageView";
import { loadEntity } from "./load";

export type EntityRouteProps = { params: Promise<{ name: string }> };

export async function EntityRoute({
  kind,
  params,
}: EntityRouteProps & { kind: EntityKind }) {
  const name = decodeSegment((await params).name);
  if (!name) notFound();
  await requireMember(entityHref({ kind, name }));
  const view = await loadEntity(db(), { kind, name });
  if (!view) notFound();
  return (
    <DrawnPictures pictures={picturesInBlocks(view.blocks)}>
      <EntityPageView key={`${kind}-${name}`} view={view} />
    </DrawnPictures>
  );
}
