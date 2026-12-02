import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';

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
          <CardDescription>
            Explore Department Head-approved internship companies and submit
            your placement request.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            Additional student modules will appear here as they are implemented.
          </p>
          <Link href="/student/companies">
            <Button size="sm">Browse Available Companies</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
