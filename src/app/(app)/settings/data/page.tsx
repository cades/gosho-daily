import { requireMember } from "~/auth/requireMember";

import { ImportForm } from "~/components/ImportForm";
import { SettingsSubpage } from "~/components/SettingsSubpage";
import { cardClass, cardTitleClass, secondaryButtonClass } from "~/components/styles";

export default async function DataSettingsPage() {
  await requireMember("/settings/data");

  return (
    <SettingsSubpage title="匯出與匯入">
      <section className={cardClass}>
        <h2 className={cardTitleClass}>匯出我的資料</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          下載你的筆記、讀完的紀錄、徽章和每日實踐。不含御書原文。JSON 適合交給 AI agent
          分析，Markdown 適合自己讀。
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href="/api/export?format=json" className={secondaryButtonClass} download>
            下載 JSON
          </a>
          <a href="/api/export?format=md" className={secondaryButtonClass} download>
            下載 Markdown
          </a>
        </div>
      </section>
      <section className={cardClass}>
        <h2 className={cardTitleClass}>從檔案匯入</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          把「匯出我的資料」下載的 JSON 檔放回來，或從另一個 gosho-daily 搬過來。匯入前會先告訴你有幾筆。
        </p>
        <ImportForm />
      </section>
    </SettingsSubpage>
  );
}
