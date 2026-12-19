import { requireMember } from "~/auth/requireMember";
import { BackfillNotice } from "~/badges/BackfillNotice";
import { BadgeBook } from "~/badges/BadgeBook";
import { stampTotals } from "~/badges/book";
import { loadBadgeEntries } from "~/badges/loadBook";
import { loadBackfillNotice } from "~/badges/notice";
import { db } from "~/db";

export default async function BadgesPage() {
  const { memberId } = await requireMember("/badges");
  const [entries, backfilled] = await Promise.all([
    loadBadgeEntries(db(), memberId),
    loadBackfillNotice(db(), memberId),
  ]);
  const { kinds, stamps } = stampTotals(entries);

  return (
    <div className="pb-8">
      <h1 className="font-serif text-2xl font-bold text-foreground">獎章</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        已經收集了 {kinds} 種章、蓋了 {stamps}{" "}
        個章。獎章只記錄你走過的路，沒有期限。
      </p>
      <BackfillNotice count={backfilled} />
      <BadgeBook entries={entries} />
    </div>
  );
}
