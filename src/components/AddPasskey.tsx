"use client";

import {
  browserSupportsWebAuthn,
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
} from "@simplewebauthn/browser";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { PASSKEY_FAILED, PASSKEY_UNSUPPORTED, passkeyErrorMessage } from "~/auth/passkeyMessages";
import { postJson } from "~/auth/postJson";

import { secondaryButtonClass } from "./styles";

async function addPasskey(): Promise<string | null> {
  if (!browserSupportsWebAuthn()) return PASSKEY_UNSUPPORTED;
  const optionsJSON = await postJson<PublicKeyCredentialCreationOptionsJSON>(
    "/api/passkeys/options",
  );
  if (!optionsJSON) return PASSKEY_FAILED;
  try {
    const added = await postJson("/api/passkeys", await startRegistration({ optionsJSON }));
    return added ? null : PASSKEY_FAILED;
  } catch (error) {
    return passkeyErrorMessage(error);
  }
}

export function AddPasskey() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function add() {
    setBusy(true);
    const result = await addPasskey();
    setProblem(result);
    setBusy(false);
    if (!result) router.refresh();
  }

  return (
    <div className="mt-4 space-y-2">
      <button type="button" className={secondaryButtonClass} disabled={busy} onClick={() => void add()}>
        新增 passkey
      </button>
      {problem && (
        <p role="alert" className="text-sm text-warning">
          {problem}
        </p>
      )}
    </div>
  );
}
