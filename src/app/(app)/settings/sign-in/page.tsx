import { loadPasskeys } from "~/auth/passkeys";
import { requireMember } from "~/auth/requireMember";
import { db } from "~/db";
import { getServerEnv } from "~/env";
import { requestOrigin } from "~/origin";

import { AddPasskey } from "~/components/AddPasskey";
import { PasskeyList } from "~/components/PasskeyList";
import { SettingsSubpage } from "~/components/SettingsSubpage";
import { cardClass, cardTitleClass } from "~/components/styles";

import { removePasskeyAction } from "../actions";

export default async function SignInSettingsPage() {
  const { memberId } = await requireMember("/settings/sign-in");
  const passkeys = await loadPasskeys(
    { client: db(), passkeySecret: getServerEnv().passkeySecret },
    { memberId, origin: await requestOrigin() },
  );

  return (
    <SettingsSubpage title="登入方式">
      <section className={cardClass}>
        <h2 className={cardTitleClass}>用 passkey 登入</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          新增之後，用 Face ID、指紋或裝置密碼就能登入，不用再貼鑰匙。鑰匙還是要留著，換手機或 passkey 不見時要用。
        </p>
        <PasskeyList passkeys={passkeys} removeAction={removePasskeyAction} />
        <AddPasskey />
      </section>
    </SettingsSubpage>
  );
}
