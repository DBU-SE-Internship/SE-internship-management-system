import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function DefenseCommitteeDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Defense Committee Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          View assigned rooms, defense schedules, student deliverables, and
          submit rubric evaluations.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Workspace Ready</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Defense Committee modules will appear here as they are implemented.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
