'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { StudentDetailsView } from '@/features/supervisor/components/StudentDetailsView';
import { useStudentDetails } from '@/features/supervisor/hooks/useStudentDetails';

export default function SupervisorStudentDetailsPage() {
  const params = useParams<{ studentId: string }>();
  const studentId = params?.studentId ?? '';
  const { details, isLoading, error, refresh } = useStudentDetails(studentId);

  return (
    <RoleGuard
      allowedRoles={['SUPERVISOR']}
      fallback={
        <Card>
          <CardContent className="p-6 text-sm text-destructive">
            Access restricted. Workplace Supervisor (SUPERVISOR) privileges are required.
          </CardContent>
        </Card>
      }
    >
      <div className="space-y-6">
        {isLoading && !details && (
          <Card>
            <CardContent className="p-0">
              <PageLoader message="Loading student details..." />
            </CardContent>
          </Card>
        )}

        {error && (
          <Alert variant="error" title="Unable to load student details">
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => void refresh()}>
                  Retry
                </Button>
                <Link
                  href="/supervisor/students"
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  Back to Students
                </Link>
              </div>
            </div>
          </Alert>
        )}

        {details && <StudentDetailsView details={details} />}
      </div>
    </RoleGuard>
  );
}
