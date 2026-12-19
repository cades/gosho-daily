import { pageLabel } from "./labels";
import type { SourceTag } from "./sourceTags";

export function sourceChipLabel(tag: SourceTag, resolvedPageLabel?: string) {
  switch (tag.kind) {
    case "dictionary":
      return "大詞典";
    case "inference":
      return "待查證";
    case "page":
      return (
        resolvedPageLabel ??
        pageLabel(tag.volume, [tag.firstPage, tag.lastPage])
      );
  }
}
