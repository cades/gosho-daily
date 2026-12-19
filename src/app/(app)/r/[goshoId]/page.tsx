import { notFound, permanentRedirect } from "next/navigation";
import { legacyReadingId, readingHref } from "~/content/labels";

export default async function LegacyReadingPage({
  params,
}: {
  params: Promise<{ goshoId: string }>;
}) {
  const readingId = legacyReadingId((await params).goshoId);
  if (!readingId) notFound();
  permanentRedirect(readingHref(readingId));
}
