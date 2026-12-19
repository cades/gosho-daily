import { safeReturnTo } from "~/auth/returnTo";

import { CenteredPage } from "~/components/CenteredPage";

import { MiniAppEntry } from "./MiniAppEntry";

export default async function TelegramEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ to?: string | string[] }>;
}) {
  const { to } = await searchParams;
  return (
    <CenteredPage>
      <MiniAppEntry
        returnTo={safeReturnTo(typeof to === "string" ? to : undefined)}
      />
    </CenteredPage>
  );
}
