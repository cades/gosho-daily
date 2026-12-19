export function PageSkeleton() {
  return (
    <div role="status" className="space-y-6 motion-safe:animate-pulse">
      <span className="sr-only">載入中</span>
      <div className="h-7 w-2/5 rounded-lg bg-muted" />
      <div className="h-32 rounded-xl bg-muted" />
      <div className="space-y-3">
        <div className="h-4 rounded bg-muted" />
        <div className="h-4 rounded bg-muted" />
        <div className="h-4 w-3/4 rounded bg-muted" />
      </div>
    </div>
  );
}
