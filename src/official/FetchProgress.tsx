import { db } from "~/db";

import { readFetchState } from "./fetch";

/**
 * While the 御書 is still being fetched from the official site, says how far
 * it has got. Shows nothing once the whole book is in.
 */
export async function FetchProgress() {
  const state = await readFetchState(db());
  if (state.status === "done") return null;
  const gosho = await db().gosho.count();
  const where =
    state.next.volume === "別冊"
      ? `別冊第 ${state.next.page} 頁`
      : `第 ${state.next.volume} 冊第 ${state.next.page} 頁`;
  return (
    <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
      正在從官網（cht.sgilibrary.org）把御書抓進你自己的資料庫，每分鐘約 20 頁，全部抓完大約要 2 個半小時。
      目前抓到{where}，已有 {gosho} 篇可以讀。
      {state.retryAt ? "官網剛才沒有回應，過幾分鐘會再試。" : ""}
    </p>
  );
}
