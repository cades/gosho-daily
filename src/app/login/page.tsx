import Link from "next/link";
import { redirect } from "next/navigation";
import { MIN_KEY_LENGTH } from "~/auth/keys";
import { OWNER_ID } from "~/auth/owner";
import { loadPasskeys } from "~/auth/passkeys";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { requestOrigin } from "~/origin";

import { CenteredPage } from "~/components/CenteredPage";
import { PasskeySignIn } from "~/components/PasskeySignIn";
import { fieldClass, primaryButtonClass, secondaryButtonClass } from "~/components/styles";

const errors: Record<string, string> = {
  "wrong-key": "鑰匙不對，請再試一次。",
  "no-key": "這個網站還沒設定鑰匙。",
  "access-off": "這個網站沒有設定 Cloudflare Access，請用鑰匙登入。",
  "access-invalid":
    "沒有收到 Cloudflare Access 的登入資料。可能 Access 還沒擋在登入路徑前面，或設定的 AUD 不對。先用鑰匙登入吧。",
  "access-not-owner": "這個 email 不是這個網站的擁有者。",
};

function accessSignIn(returnTo: string | undefined): string {
  const params = new URLSearchParams();
  if (returnTo) params.set("returnTo", returnTo);
  const query = params.toString();
  return `/api/sign-in/access${query ? `?${query}` : ""}`;
}

async function hasPasskey(passkeySecret: string): Promise<boolean> {
  const passkeys = await loadPasskeys(
    { client: db(), passkeySecret },
    { memberId: OWNER_ID, origin: await requestOrigin() },
  );
  return passkeys.some(({ problem }) => !problem);
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    returnTo?: string | string[];
    error?: string;
    method?: string;
  }>;
}) {
  const { returnTo: rawReturnTo, error, method } = await searchParams;
  const returnTo = typeof rawReturnTo === "string" ? rawReturnTo : undefined;
  const { loginKey, loginKeyProblem, passkeySecret, access, dev } = getServerEnv();
  const passkey = loginKey !== null && (await hasPasskey(passkeySecret));

  // With Cloudflare Access and no passkey of our own, go straight to its sign-in page.
  if (loginKey && access && !passkey && !error && method !== "key")
    redirect(accessSignIn(returnTo));

  if (!loginKey)
    return (
      <CenteredPage>
        <div className="space-y-3 text-sm text-foreground">
          <p>
            {loginKeyProblem === "too-short"
              ? `GOSHO_KEY 太短了，至少要 ${MIN_KEY_LENGTH} 個字。`
              : "這個網站還沒設定鑰匙，所以還不能登入。"}
          </p>
          <p className="text-muted-foreground">
            到 Cloudflare 後台打開這個 Worker，在「設定 → 變數和祕密」新增一個祕密，名稱填
            <code className="mx-1">GOSHO_KEY</code>
            ，值是只有你知道的一串字。存好後重新整理這頁。
          </p>
          {dev.login && (
            <Link href="/dev/login" className="inline-block text-accent underline">
              開發用登入
            </Link>
          )}
        </div>
      </CenteredPage>
    );

  return (
    <CenteredPage>
      {(passkey || access) && (
        <div className="mb-8 space-y-3">
          {passkey && <PasskeySignIn returnTo={returnTo} />}
          {access && (
            <a
              href={accessSignIn(returnTo)}
              className={`${passkey ? secondaryButtonClass : primaryButtonClass} w-full`}
            >
              {passkey ? "用 email 驗證碼登入" : "用 passkey 或 email 登入"}
            </a>
          )}
          <p className="text-center text-sm text-muted-foreground">或用鑰匙登入</p>
        </div>
      )}
      <form action="/api/sign-in" method="post" className="space-y-4">
        <label className="block text-sm text-foreground">
          鑰匙
          <input
            type="password"
            name="key"
            required
            autoComplete="current-password"
            autoFocus={!access && !passkey}
            className={`${fieldClass} mt-1 w-full`}
          />
        </label>
        {returnTo && (
          <input type="hidden" name="returnTo" value={returnTo} />
        )}
        {error && errors[error] && (
          <p role="alert" className="text-sm text-warning">
            {errors[error]}
          </p>
        )}
        <button type="submit" className={`${primaryButtonClass} w-full`}>
          登入
        </button>
      </form>
    </CenteredPage>
  );
}
