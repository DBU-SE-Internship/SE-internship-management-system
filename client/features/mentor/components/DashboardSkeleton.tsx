import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';

export function DashboardSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-4 md:grid-cols-3"
      aria-busy="true"
      aria-label="Loading dashboard summary"
    >
      {[0, 1, 2].map((index) => (
        <Card key={index} className="flex flex-col justify-between">
          <CardHeader className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 animate-pulse rounded bg-muted" />
              <div className="h-5 w-16 animate-pulse rounded-full bg-muted" />
            </div>
            <div className="h-8 w-20 animate-pulse rounded bg-muted" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="h-3.5 w-full animate-pulse rounded bg-muted" />
            <div className="h-3.5 w-3/4 animate-pulse rounded bg-muted" />
          </CardContent>
          <CardFooter>
            <div className="h-8 w-full animate-pulse rounded-md bg-muted" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
