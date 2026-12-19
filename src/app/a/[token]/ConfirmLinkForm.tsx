"use client";

import Link from "next/link";
import { useActionState } from "react";

import { primaryButtonClass } from "~/components/styles";

import type { LinkActionResult } from "./actions";

type Props = {
  token: string;
  action: (
    previous: LinkActionResult,
    formData: FormData,
  ) => Promise<LinkActionResult>;
  question: string;
  detail?: string;
  confirm: string;
  done: string;
  settingsHref: string;
};

export function ConfirmLinkForm({
  token,
  action,
  question,
  detail,
  confirm,
  done,
  settingsHref,
}: Props) {
  const [result, formAction, pending] = useActionState(action, null);

  if (result)
    return (
      <div className="space-y-4">
        <p role="status" className="text-foreground">
          {result.status === "done" ? done : "這個連結已經失效"}
        </p>
        <Link
          href={settingsHref}
          className="text-sm underline underline-offset-4 text-muted-foreground hover:text-foreground"
        >
          到通知設定頁
        </Link>
      </div>
    );

  return (
    <>
      <p className="text-foreground">{question}</p>
      {detail && <p className="mt-2 text-sm text-muted-foreground">{detail}</p>}
      <form
        action={formAction}
        className="mt-6 flex flex-col items-stretch gap-3"
      >
        <input type="hidden" name="token" value={token} />
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {confirm}
        </button>
      </form>
    </>
  );
}
