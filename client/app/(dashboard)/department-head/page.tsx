import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function DepartmentHeadDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Department Head Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Oversee stakeholder provisioning, industry partnerships, placements,
          and defense scheduling.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Workspace Ready</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Department Head modules will appear here as they are implemented.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
