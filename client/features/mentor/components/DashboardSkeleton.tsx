export function DashboardSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-6 md:grid-cols-2"
      aria-busy="true"
      aria-label="Loading dashboard summary"
    >
      {[0, 1].map((index) => (
        <div
          key={index}
          className="flex min-h-[420px] flex-col items-center justify-center border border-border bg-card px-10 py-14"
        >
          <div className="mb-4 h-12 w-14 animate-pulse rounded bg-muted" />
          <div className="h-7 w-48 animate-pulse rounded bg-muted" />
          <div className="mt-4 h-4 w-64 animate-pulse rounded bg-muted" />
          <div className="mt-8 h-4 w-36 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}
