import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function StudentDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Student Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Track your internship placement, tasks, weekly reports, schedules,
          and evaluation marks.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Workspace Ready</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Student modules will appear here as they are implemented.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
