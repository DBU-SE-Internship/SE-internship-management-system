'use client';

import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AssignedStudentsTable } from '@/features/supervisor/components/AssignedStudentsTable';
import { useAssignedStudents } from '@/features/supervisor/hooks/useAssignedStudents';

export default function SupervisorAssignedStudentsPage() {
  const {
    students,
    pagination,
    search,
    statusFilter,
    isLoading,
    error,
    setSearch,
    setStatusFilter,
    setPage,
    refresh,
  } = useAssignedStudents();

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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Assigned Students
            </h1>
            <p className="text-sm text-muted-foreground">
              View interns assigned to your workplace supervision, check attendance
              alerts, and open detailed profiles.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refresh()}
              isLoading={isLoading}
            >
              Refresh
            </Button>
            <Link
              href="/supervisor"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Dashboard
            </Link>
          </div>
        </div>

        {error && (
          <Alert variant="error" title="Unable to load assigned students">
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={() => void refresh()}>
                Retry
              </Button>
            </div>
          </Alert>
        )}

        <AssignedStudentsTable
          students={students}
          pagination={pagination}
          search={search}
          statusFilter={statusFilter}
          isLoading={isLoading}
          onSearchChange={setSearch}
          onStatusFilterChange={setStatusFilter}
          onPageChange={setPage}
        />
      </div>
    </RoleGuard>
  );
}
