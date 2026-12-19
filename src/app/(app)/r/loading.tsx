import { PageSkeleton } from "~/components/shell/PageSkeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-3 sm:px-6">
      <PageSkeleton />
    </div>
  );
}
