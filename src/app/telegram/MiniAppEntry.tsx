"use client";

import Script from "next/script";
import { useState } from "react";
import { z } from "zod";
import { TELEGRAM_WEB_APP_SCRIPT } from "~/telegram/entry";

import { primaryButtonClass } from "~/components/styles";

type TelegramWebApp = {
  initData: string;
  platform: string;
  ready(): void;
  openLink(url: string): void;
};

declare global {
  interface Window {
    Telegram?: { WebApp: TelegramWebApp };
  }
}

const WEB_CLIENTS = new Set(["web", "weba", "webk"]);

const REFUSALS = {
  "not-linked":
    "這個 Telegram 帳號還沒有連結御書推播。請先用瀏覽器登入御書網站，到設定頁按「連結 Telegram」。",
  invalid:
    "登入資料過期了。請關掉這個視窗，再從 Telegram 訊息點一次「讀這段」。",
  unavailable: "現在沒辦法登入，請稍後再試。",
};

type Refusal = keyof typeof REFUSALS;
type Status = "opening" | "web-client" | Refusal;

const isRefusal = (status: Status): status is Refusal => status in REFUSALS;

const sessionResultSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("ok"), redirectTo: z.string() }),
  z.object({ kind: z.enum(["not-linked", "invalid", "unavailable"]) }),
]);

async function requestSession(initData: string, returnTo: string) {
  const response = await fetch("/api/telegram/mini-app", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ initData, returnTo }),
  }).catch(() => null);
  const body: unknown = response?.ok
    ? await response.json().catch(() => null)
    : null;
  const result = sessionResultSchema.safeParse(body);
  return result.success ? result.data : { kind: "unavailable" as const };
}

export function MiniAppEntry({ returnTo }: { returnTo: string }) {
  const [status, setStatus] = useState<Status>("opening");

  async function openReading() {
    const webApp = window.Telegram?.WebApp;
    if (!webApp?.initData) {
      window.location.replace(returnTo);
      return;
    }
    webApp.ready();
    if (WEB_CLIENTS.has(webApp.platform)) {
      setStatus("web-client");
      return;
    }
    const result = await requestSession(webApp.initData, returnTo);
    if (result.kind === "ok") window.location.replace(result.redirectTo);
    else setStatus(result.kind);
  }

  function openInBrowser() {
    const url = new URL(returnTo, window.location.origin).href;
    window.Telegram?.WebApp.openLink(url);
  }

  return (
    <>
      <Script
        src={TELEGRAM_WEB_APP_SCRIPT}
        onReady={() => void openReading()}
        onError={() => window.location.replace(returnTo)}
      />
      {status === "opening" && (
        <p className="text-center text-muted-foreground">正在打開…</p>
      )}
      {status === "web-client" && (
        <div className="flex flex-col items-center gap-6">
          <p className="leading-relaxed text-foreground">
            網頁版 Telegram 沒辦法在這個視窗登入。請在瀏覽器的新分頁打開再登入。
          </p>
          <button
            type="button"
            className={primaryButtonClass}
            onClick={openInBrowser}
          >
            在新分頁打開
          </button>
        </div>
      )}
      {isRefusal(status) && (
        <p className="leading-relaxed text-foreground">{REFUSALS[status]}</p>
      )}
    </>
  );
}
