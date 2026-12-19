"use client";

import {
  browserSupportsWebAuthn,
  startAuthentication,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { useState } from "react";

import {
  PASSKEY_FAILED,
  PASSKEY_UNKNOWN,
  PASSKEY_UNSUPPORTED,
  passkeyErrorMessage,
} from "~/auth/passkeyMessages";
import { postJson } from "~/auth/postJson";

import { primaryButtonClass } from "./styles";

type Result = { redirectTo: string } | { problem: string };
type Answer = { kind: "ok"; redirectTo: string } | { kind: "invalid" | "unknown-passkey" };

async function signIn(returnTo: string | undefined): Promise<Result> {
  if (!browserSupportsWebAuthn()) return { problem: PASSKEY_UNSUPPORTED };
  const optionsJSON = await postJson<PublicKeyCredentialRequestOptionsJSON>(
    "/api/sign-in/passkey/options",
  );
  if (!optionsJSON) return { problem: PASSKEY_FAILED };
  try {
    const response = await startAuthentication({ optionsJSON });
    const answer = await postJson<Answer>("/api/sign-in/passkey", { response, returnTo });
    if (answer?.kind === "ok") return { redirectTo: answer.redirectTo };
    return { problem: answer?.kind === "unknown-passkey" ? PASSKEY_UNKNOWN : PASSKEY_FAILED };
  } catch (error) {
    return { problem: passkeyErrorMessage(error) };
  }
}

export function PasskeySignIn({ returnTo }: { returnTo: string | undefined }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setProblem(null);
    const result = await signIn(returnTo);
    if ("redirectTo" in result) {
      window.location.assign(result.redirectTo);
      return;
    }
    setProblem(result.problem);
    setBusy(false);
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        className={`${primaryButtonClass} w-full`}
        disabled={busy}
        onClick={() => void submit()}
      >
        用 passkey 登入
      </button>
      {problem && (
        <p role="alert" className="text-sm text-warning">
          {problem}
        </p>
      )}
    </div>
  );
}
