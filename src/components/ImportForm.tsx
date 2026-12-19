"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { primaryButtonClass, secondaryButtonClass } from "~/components/styles";

type Summary = {
  settings: boolean;
  notes: number;
  completions: number;
  deliveries: number;
  badges: number;
  dailyPractice: number;
  matchedByPage: number;
  skipped: string[];
};

type State =
  | { step: "pick" }
  | { step: "checking" }
  | { step: "refused"; issues: string[] }
  | { step: "ready"; text: string; summary: Summary }
  | { step: "importing" }
  | { step: "done"; summary: Summary; badges: number | null };

async function send(path: string, body: string) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  }).catch(() => null);
  return response ? ((await response.json().catch(() => null)) as Record<string, unknown> | null) : null;
}

function counts(summary: Summary): string {
  const parts = [
    summary.notes && `筆記 ${summary.notes} 則`,
    summary.completions && `讀完紀錄 ${summary.completions} 筆`,
    summary.deliveries && `送出紀錄 ${summary.deliveries} 筆`,
    summary.badges && `徽章 ${summary.badges} 個`,
    summary.dailyPractice && `每日實踐 ${summary.dailyPractice} 天`,
    summary.settings && "訂閱設定",
  ].filter(Boolean);
  return parts.length ? parts.join("、") : "沒有可以匯入的資料";
}

/** Imports a file downloaded from 匯出我的資料, here or in another gosho-daily. */
export function ImportForm() {
  const router = useRouter();
  const [state, setState] = useState<State>({ step: "pick" });

  async function check(file: File) {
    setState({ step: "checking" });
    const text = await file.text();
    const result = await send("/api/import?dryRun=1", text);
    if (result?.ok) setState({ step: "ready", text, summary: result.summary as Summary });
    else setState({ step: "refused", issues: (result?.issues as string[]) ?? ["現在沒辦法檢查這個檔案，請稍後再試。"] });
  }

  async function confirm(text: string) {
    setState({ step: "importing" });
    const result = await send("/api/import", text);
    if (!result?.ok) {
      setState({ step: "refused", issues: (result?.issues as string[]) ?? ["匯入沒有完成，請再試一次。同一個檔案重新匯入不會重複。"] });
      return;
    }
    const badges = await send("/api/import/badges", "{}");
    // The other pages may already be loaded, from before the import.
    router.refresh();
    setState({
      step: "done",
      summary: result.summary as Summary,
      badges: badges?.ok ? (badges.badges as number) : null,
    });
  }

  return (
    <div className="mt-4 space-y-3 text-sm">
      {(state.step === "pick" || state.step === "refused" || state.step === "done") && (
        <label className={`${secondaryButtonClass} inline-block cursor-pointer`}>
          選擇檔案
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void check(file);
            }}
          />
        </label>
      )}
      {state.step === "checking" && <p className="text-muted-foreground">正在檢查檔案…</p>}
      {state.step === "importing" && <p className="text-muted-foreground">正在匯入…</p>}
      {state.step === "refused" && (
        <div role="alert" className="text-warning">
          <p>這個檔案沒辦法匯入：</p>
          <ul className="mt-1 list-disc pl-5">
            {state.issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      )}
      {state.step === "ready" && (
        <div className="space-y-3">
          <p>會匯入：{counts(state.summary)}。</p>
          {state.summary.matchedByPage > 0 && (
            <p className="text-muted-foreground">
              其中 {state.summary.matchedByPage} 筆在這裡的段落編號不一樣，會照同一頁對過去。
            </p>
          )}
          {state.summary.skipped.length > 0 && (
            <p className="text-muted-foreground">
              有 {state.summary.skipped.length} 筆找不到同一頁的段落，會跳過。
            </p>
          )}
          <p className="text-muted-foreground">
            同一筆資料會用檔案裡的覆蓋，其他資料不會被刪掉。同一個檔案匯入兩次，結果一樣。
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={primaryButtonClass} onClick={() => void confirm(state.text)}>
              匯入
            </button>
            <button type="button" className={secondaryButtonClass} onClick={() => setState({ step: "pick" })}>
              取消
            </button>
          </div>
        </div>
      )}
      {state.step === "done" && (
        <p>
          匯入好了：{counts(state.summary)}。
          {state.badges ? `依照讀完的紀錄，另外拿到 ${state.badges} 個徽章。` : ""}
        </p>
      )}
    </div>
  );
}
