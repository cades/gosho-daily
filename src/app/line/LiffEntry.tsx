"use client";

import Script from "next/script";
import { useState } from "react";
import { z } from "zod";
import { LIFF_SDK_SCRIPT } from "~/line/liff";

import { primaryButtonClass } from "~/components/styles";

type Liff = {
  init(config: { liffId: string }): Promise<void>;
  isInClient(): boolean;
  isLoggedIn(): boolean;
  login(config?: { redirectUri?: string }): void;
  getIDToken(): string | null;
};

declare global {
  interface Window {
    liff?: Liff;
  }
}

const REFUSALS = {
  "no-liff-id":
    "這個網站還沒讀到 LINE_LIFF_ID。請確認 Cloudflare 裡的 LINE_LIFF_ID 是 Text、值只有那串 ID，加完有按 Deploy。",
  "no-sdk": "載入不了 LINE 的登入程式，請關掉這個視窗再試一次。",
  "cookie-lost":
    "LINE 確認是你了，但這個視窗沒有留住登入狀態，所以沒辦法自動登入。",
  "not-linked":
    "這個 LINE 帳號還沒有連結御書推播。請先用瀏覽器登入御書網站，到設定頁按「連結 LINE」。",
  invalid: "登入資料過期了。請關掉這個視窗，再從 LINE 訊息點一次「讀這段」。",
  unavailable: "現在沒辦法登入，請稍後再試。",
};

type Refusal = keyof typeof REFUSALS;
type Status =
  | { kind: "opening" }
  | { kind: "refused"; reason: Refusal }
  | { kind: "init-failed"; detail: string }
  | { kind: "outside-line" };

const sessionResultSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("ok"), redirectTo: z.string() }),
  z.object({ kind: z.enum(["not-linked", "invalid", "unavailable"]) }),
]);

async function requestSession(idToken: string, returnTo: string) {
  const response = await fetch("/api/line/liff", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ idToken, returnTo }),
  }).catch(() => null);
  const body: unknown = response?.ok
    ? await response.json().catch(() => null)
    : null;
  const result = sessionResultSchema.safeParse(body);
  return result.success ? result.data : { kind: "unavailable" as const };
}

async function sessionKept(): Promise<boolean> {
  const response = await fetch("/api/line/liff", { cache: "no-store" }).catch(() => null);
  const body: unknown = response?.ok ? await response.json().catch(() => null) : null;
  return z.object({ signedIn: z.boolean() }).safeParse(body).data?.signedIn ?? false;
}

export function LiffEntry({
  liffId,
  returnTo,
}: {
  liffId: string | null;
  returnTo: string;
}) {
  const [status, setStatus] = useState<Status>({ kind: "opening" });
  const refuse = (reason: Refusal) => setStatus({ kind: "refused", reason });

  async function openReading() {
    const liff = window.liff;
    if (!liffId) return refuse("no-liff-id");
    if (!liff) return refuse("no-sdk");
    try {
      await liff.init({ liffId });
    } catch (error) {
      const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
      setStatus({
        kind: "init-failed",
        detail: [code, message].filter((part) => typeof part === "string").join(": "),
      });
      return;
    }
    // The first visit carries the page to open in liff.state; the SDK then
    // moves to /line?to=... and this runs again there.
    if (new URLSearchParams(window.location.search).has("liff.state")) return;
    // Opened in an ordinary browser: the usual sign-in applies.
    if (!liff.isInClient()) {
      setStatus({ kind: "outside-line" });
      return;
    }
    if (!liff.isLoggedIn()) {
      liff.login({ redirectUri: window.location.href });
      return;
    }
    const idToken = liff.getIDToken();
    if (!idToken) return refuse("invalid");
    const result = await requestSession(idToken, returnTo);
    if (result.kind !== "ok") return refuse(result.kind);
    if (!(await sessionKept())) return refuse("cookie-lost");
    window.location.replace(result.redirectTo);
  }

  return (
    <>
      <Script
        src={LIFF_SDK_SCRIPT}
        onReady={() => void openReading()}
        onError={() => refuse("no-sdk")}
      />
      {status.kind === "opening" && (
        <p className="text-center text-muted-foreground">正在打開…</p>
      )}
      {status.kind === "refused" && (
        <p className="leading-relaxed text-foreground">{REFUSALS[status.reason]}</p>
      )}
      {status.kind === "init-failed" && (
        <div className="space-y-3 leading-relaxed text-foreground">
          <p>
            LINE 的登入程式啟動失敗。請確認 LIFF 的 Endpoint URL 剛好是這個網站的網址加上
            /line，LINE_LIFF_ID 也是同一個 LIFF app 的 ID。
          </p>
          {status.detail && (
            <p className="break-all text-sm text-muted-foreground">{status.detail}</p>
          )}
        </div>
      )}
      {status.kind === "outside-line" && (
        <div className="flex flex-col items-center gap-4 text-foreground">
          <p className="leading-relaxed">
            這個頁面不是在 LINE 裡打開的，所以沒辦法用 LINE 自動登入。
          </p>
          <a className={primaryButtonClass} href={returnTo}>
            繼續
          </a>
        </div>
      )}
    </>
  );
}
