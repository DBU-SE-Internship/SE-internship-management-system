import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function SupervisorDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Industry Supervisor Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Assign workplace tasks, record student attendance, review reports, and
          send evaluations.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Workspace Ready</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Supervisor modules will appear here as they are implemented.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
