'use client';

import Link from 'next/link';
import type { PaginationMeta } from '@/types/api.types';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { formatDate, formatEnum } from '@/lib/utils';
import { SUPERVISOR_INPUT_LIMITS } from '../constants/supervisor-input-limits';
import { useAssignedStudents } from '../hooks/useAssignedStudents';
import type {
  AssignedStudentListItem,
  PlacementStatus,
} from '../types/supervisor.types';

interface AssignedStudentsTableProps {
  students: AssignedStudentListItem[];
  pagination: PaginationMeta | null;
  search: string;
  statusFilter: PlacementStatus | '';
  isLoading: boolean;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: PlacementStatus | '') => void;
  onPageChange: (page: number) => void;
}

const PLACEMENT_STATUS_BADGE: Record<PlacementStatus, BadgeVariant> = {
  ASSIGNED: 'primary',
  ACTIVE: 'success',
  COMPLETED: 'outline',
  TERMINATED: 'destructive',
};

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'TERMINATED', label: 'Terminated' },
];

export function AssignedStudentsTable({
  students,
  pagination,
  search,
  statusFilter,
  isLoading,
  onSearchChange,
  onStatusFilterChange,
  onPageChange,
}: AssignedStudentsTableProps) {
  return (
    <Card>
      <CardHeader className="gap-4 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <CardTitle>Assigned Interns</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Students assigned to your workplace supervision by your Company Representative.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:w-[420px]">
          <Input
            placeholder="Search name, ID, email, or university..."
            aria-label="Search assigned students"
            maxLength={SUPERVISOR_INPUT_LIMITS.studentSearchMax}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          <Select
            aria-label="Filter by placement status"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as PlacementStatus | '')
            }
          />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading && students.length === 0 ? (
          <PageLoader message="Loading assigned students..." />
        ) : students.length === 0 ? (
          <EmptyState
            title="No assigned students found"
            description={
              search || statusFilter
                ? 'Try clearing your search or status filter.'
                : 'No students have been assigned to you yet.'
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/60 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-6 py-3 font-semibold">Student</th>
                  <th className="px-6 py-3 font-semibold">University</th>
                  <th className="px-6 py-3 font-semibold">Period</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold">Tasks</th>
                  <th className="px-6 py-3 font-semibold">Absences</th>
                  <th className="px-6 py-3 font-semibold">Evaluation</th>
                  <th className="px-6 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {students.map((student) => (
                  <tr
                    key={student.placementId}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="px-6 py-4">
                      <p className="font-semibold text-foreground">
                        {student.studentName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {student.studentIdentifier} &bull; {student.studentEmail}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-foreground">
                        {student.studentUniversity}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {student.studentDepartment}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(student.startDate)} &ndash;{' '}
                      {formatDate(student.endDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge variant={PLACEMENT_STATUS_BADGE[student.placementStatus]}>
                        {formatEnum(student.placementStatus)}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <span className="font-medium text-foreground">
                        {student.activeTasksCount} Active
                      </span>
                      {student.pendingReviewsCount > 0 && (
                        <p className="text-muted-foreground">
                          {student.pendingReviewsCount} pending review
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge
                        variant={
                          student.totalAbsentDays > 5
                            ? 'destructive'
                            : student.totalAbsentDays === 5
                              ? 'warning'
                              : 'outline'
                        }
                      >
                        {student.totalAbsentDays > 5
                          ? `${student.totalAbsentDays} Absent (> 5 Fail Flag)`
                          : student.totalAbsentDays === 5
                            ? '5 / 5 Absent (Warning)'
                            : `${student.totalAbsentDays} Absent`}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge
                        variant={
                          student.evaluationStatus === 'SUBMITTED'
                            ? 'success'
                            : 'secondary'
                        }
                      >
                        {formatEnum(student.evaluationStatus)}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <Link
                        href={`/supervisor/students/${encodeURIComponent(student.studentId)}`}
                        className={buttonVariants({ variant: 'outline', size: 'sm' })}
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      {pagination && pagination.totalItems > 0 && (
        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">
            Showing page {pagination.page} of {pagination.totalPages} (
            {pagination.totalItems} total student
            {pagination.totalItems === 1 ? '' : 's'})
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasPrevPage || isLoading}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasNextPage || isLoading}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </CardFooter>
      )}
    </Card>
  );
}

export function SupervisorAssignedStudentsClient() {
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
