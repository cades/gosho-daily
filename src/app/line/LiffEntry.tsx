"use client";

import Script from "next/script";
import { useState } from "react";
import { z } from "zod";
import { LIFF_SDK_SCRIPT } from "~/line/liff";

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
  "not-linked":
    "這個 LINE 帳號還沒有連結御書推播。請先用瀏覽器登入御書網站，到設定頁按「連結 LINE」。",
  invalid: "登入資料過期了。請關掉這個視窗，再從 LINE 訊息點一次「讀這段」。",
  unavailable: "現在沒辦法登入，請稍後再試。",
};

type Refusal = keyof typeof REFUSALS;
type Status = "opening" | Refusal;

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

export function LiffEntry({
  liffId,
  returnTo,
}: {
  liffId: string | null;
  returnTo: string;
}) {
  const [status, setStatus] = useState<Status>("opening");

  async function openReading() {
    const liff = window.liff;
    if (!liff || !liffId) {
      window.location.replace(returnTo);
      return;
    }
    try {
      await liff.init({ liffId });
    } catch {
      window.location.replace(returnTo);
      return;
    }
    // The first visit carries the page to open in liff.state; the SDK then
    // moves to /line?to=... and this runs again there.
    if (new URLSearchParams(window.location.search).has("liff.state")) return;
    // Opened in an ordinary browser: the usual sign-in applies.
    if (!liff.isInClient()) {
      window.location.replace(returnTo);
      return;
    }
    if (!liff.isLoggedIn()) {
      liff.login({ redirectUri: window.location.href });
      return;
    }
    const idToken = liff.getIDToken();
    if (!idToken) {
      setStatus("invalid");
      return;
    }
    const result = await requestSession(idToken, returnTo);
    if (result.kind === "ok") window.location.replace(result.redirectTo);
    else setStatus(result.kind);
  }

  return (
    <>
      <Script
        src={LIFF_SDK_SCRIPT}
        onReady={() => void openReading()}
        onError={() => window.location.replace(returnTo)}
      />
      {status === "opening" ? (
        <p className="text-center text-muted-foreground">正在打開…</p>
      ) : (
        <p className="leading-relaxed text-foreground">{REFUSALS[status]}</p>
      )}
    </>
  );
}
