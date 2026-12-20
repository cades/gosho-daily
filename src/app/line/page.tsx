import { safeReturnTo } from "~/auth/returnTo";
import { getServerEnv } from "~/env";

import { CenteredPage } from "~/components/CenteredPage";

import { LiffEntry } from "./LiffEntry";

/** The LIFF app's endpoint: signs in with the owner's LINE account inside LINE. */
export default async function LineEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ to?: string | string[] }>;
}) {
  const { to } = await searchParams;
  const returnTo = safeReturnTo(typeof to === "string" ? to : undefined);
  return (
    <CenteredPage>
      <LiffEntry liffId={getServerEnv().line?.liffId ?? null} returnTo={returnTo} />
    </CenteredPage>
  );
}
