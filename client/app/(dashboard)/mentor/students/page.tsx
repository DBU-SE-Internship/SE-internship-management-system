'use client';

import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function MentorAssignedStudentsPage() {
  return (
    <RoleGuard allowedRoles={['MENTOR']}>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Assigned Students
            </h1>
            <p className="text-sm text-muted-foreground">
              View students assigned to your supervision and access their internship profiles.
            </p>
          </div>
          <Link
            href="/mentor"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Back to Dashboard
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Student Directory</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Assigned student profiles and placement details will be implemented here under FR-2.
            </p>
          </CardContent>
        </Card>
      </div>
    </RoleGuard>
  );
}
