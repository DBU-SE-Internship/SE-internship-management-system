import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function CompanyRepDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Company Representative Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Publish internship capacities, manage workplace supervisors, and view
          assigned interns.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Workspace Ready</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Company Representative modules will appear here as they are
            implemented.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
