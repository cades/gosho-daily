import type { PasskeyListItem } from "~/auth/passkeys";
import { formatTaipeiDateTime } from "~/content/taipeiDate";

import { secondaryButtonClass } from "./styles";

const dayOf = (date: Date) => formatTaipeiDateTime(date).slice(0, 10);

function problemLine({ problem, rpId }: PasskeyListItem): string | null {
  if (problem === "other-address")
    return `這是在 ${rpId} 新增的，在這個網址不能用。刪掉後重新新增一個就好。`;
  if (problem === "old-key") return "換過鑰匙，這個已經失效。刪掉後重新新增一個就好。";
  return null;
}

export function PasskeyList({
  passkeys,
  removeAction,
}: {
  passkeys: PasskeyListItem[];
  removeAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <ul className="divide-y divide-border">
      {passkeys.map((passkey) => {
        const problem = problemLine(passkey);
        return (
          <li key={passkey.id} className="flex items-center justify-between gap-4 py-3">
            <span className="text-sm text-foreground">
              {passkey.name}
              <span className="ml-3 text-muted-foreground">
                {dayOf(passkey.createdAt)} 新增，
                {passkey.lastUsedAt ? `${dayOf(passkey.lastUsedAt)} 用過` : "還沒用過"}
              </span>
              {problem && <span className="block text-xs text-warning">{problem}</span>}
            </span>
            <form action={removeAction}>
              <input type="hidden" name="id" value={passkey.id} />
              <button type="submit" className={`${secondaryButtonClass} shrink-0 !px-4 !py-1.5`}>
                刪除
              </button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
