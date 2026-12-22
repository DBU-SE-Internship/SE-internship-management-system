'use client';

import Link from 'next/link';
import { Alert } from '@/components/feedback/alert';
import { LoadingSpinner } from '@/components/feedback/loading-spinner';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMentorDashboardOverview } from '../hooks/useMentorManagement';

export function MentorManagementOverview() {
  const { overview, isLoading, errorMessage, refresh } =
    useMentorDashboardOverview();

  if (errorMessage) {
    return (
      <Alert variant="error" title="Could not load mentor dashboard statistics">
        <p>{errorMessage}</p>
        <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
          Retry
        </Button>
      </Alert>
    );
  }

  return (
    <section aria-labelledby="mentor-overview-title" className="space-y-4">
      <div>
        <h2 id="mentor-overview-title" className="text-lg font-semibold text-foreground">
          Academic Mentor Overview
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Current totals from registered mentor profiles and student assignments.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Registered mentors
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingSpinner label="Loading mentor count" />
            ) : (
              <p className="text-3xl font-semibold text-foreground">
                {overview?.totalMentors ?? '—'}
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Students currently assigned
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingSpinner label="Loading assigned student count" />
            ) : (
              <p className="text-3xl font-semibold text-foreground">
                {overview?.totalAssignedStudents ?? '—'}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Link
        className={buttonVariants({ variant: 'outline', size: 'sm' })}
        href="/department-head/mentors"
      >
        Open mentor management
      </Link>
    </section>
  );
}
