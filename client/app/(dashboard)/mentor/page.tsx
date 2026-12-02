import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function MentorDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Academic Mentor Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Review assigned students, provide feedback on weekly and final
          reports, and track progress.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Workspace Ready</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Mentor modules will appear here as they are implemented.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
