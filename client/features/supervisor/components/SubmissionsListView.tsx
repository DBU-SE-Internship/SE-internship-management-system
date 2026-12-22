'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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
import { useSupervisorTasks } from '../hooks/useSupervisorTasks';
import type { SupervisorTaskStatus } from '../types/supervisor.types';

const SUBMISSION_TASK_STATUS_BADGE: Record<SupervisorTaskStatus, BadgeVariant> = {
  ASSIGNED: 'primary',
  SUBMITTED: 'warning',
  REVIEWED: 'success',
  RETURNED: 'secondary',
  CANCELLED: 'outline',
};

const SUBMISSION_STATUS_OPTIONS = [
  { value: '', label: 'All Submissions' },
  { value: 'SUBMITTED', label: 'Pending Review' },
  { value: 'REVIEWED', label: 'Approved' },
  { value: 'RETURNED', label: 'Returned for Revision' },
];

export function SupervisorSubmissionsClient() {
  const searchParams = useSearchParams();
  const initialStudentId = searchParams.get('studentId') ?? '';

  const {
    tasks,
    pagination,
    search,
    studentFilter,
    statusFilter,
    isLoading,
    error,
    setPage,
    handleSearchChange,
    handleStudentFilterChange,
    handleStatusFilterChange,
    refresh,
  } = useSupervisorTasks(initialStudentId, { hasSubmissions: true });

  const { students } = useAssignedStudents();

  const studentOptions = [
    { value: '', label: 'All Students' },
    ...students.map((s) => ({
      value: s.studentId,
      label: `${s.studentName} (${s.studentIdentifier})`,
    })),
  ];

  return (
    <RoleGuard allowedRoles={['SUPERVISOR']}>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Task Submissions
            </h1>
            <p className="text-sm text-muted-foreground">
              Inspect submitted internship deliverables, review attachments and
              links, and approve work or return it for revision.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refresh()}
            isLoading={isLoading}
          >
            Refresh
          </Button>
        </div>

        {error && (
          <Alert variant="error" title="Unable to load task submissions">
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={() => void refresh()}>
                Retry
              </Button>
            </div>
          </Alert>
        )}

        <Card>
          <CardHeader className="gap-4 border-b border-border pb-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Submitted Deliverables</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  Tasks with at least one student submission appear here for
                  feedback and approval.
                </p>
              </div>
              <Link
                href="/supervisor/tasks"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Manage Assigned Tasks
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <Input
                placeholder="Search submitted task, project, or student..."
                aria-label="Search submissions"
                maxLength={SUPERVISOR_INPUT_LIMITS.taskSearchMax}
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
              <Select
                aria-label="Filter by student"
                options={studentOptions}
                value={studentFilter}
                onChange={(e) => handleStudentFilterChange(e.target.value)}
              />
              <Select
                aria-label="Filter by review status"
                options={SUBMISSION_STATUS_OPTIONS}
                value={statusFilter}
                onChange={(e) =>
                  handleStatusFilterChange(
                    e.target.value as SupervisorTaskStatus | ''
                  )
                }
              />
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {isLoading && tasks.length === 0 ? (
              <PageLoader message="Loading task submissions..." />
            ) : tasks.length === 0 ? (
              <EmptyState
                title="No task submissions found"
                description={
                  search || studentFilter || statusFilter
                    ? 'Try clearing your search or review status filters.'
                    : 'Once your assigned students submit tasks from their portal, their deliverables will appear here.'
                }
                action={
                  <Link
                    href="/supervisor/tasks/create"
                    className={buttonVariants({ variant: 'primary', size: 'sm' })}
                  >
                    Assign a Task
                  </Link>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-muted/60 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-6 py-3 font-semibold">
                        Task / Project
                      </th>
                      <th className="px-6 py-3 font-semibold">Student</th>
                      <th className="px-6 py-3 font-semibold">Status</th>
                      <th className="px-6 py-3 font-semibold">Submission</th>
                      <th className="px-6 py-3 font-semibold">Submitted At</th>
                      <th className="px-6 py-3 text-right font-semibold">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {tasks.map((task) => (
                      <tr
                        key={task.id}
                        className="transition-colors hover:bg-muted/30"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-foreground">
                              {task.title}
                            </p>
                            {task.taskType === 'PROJECT' ? (
                              <Badge variant="secondary">Project</Badge>
                            ) : (
                              task.projectName && (
                                <Badge variant="outline">
                                  {task.projectName}
                                </Badge>
                              )
                            )}
                          </div>
                          <p className="line-clamp-1 max-w-xs text-xs text-muted-foreground">
                            {task.instructions}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-medium text-foreground">
                            {task.studentName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {task.studentIdentifier}
                          </p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge
                            variant={SUBMISSION_TASK_STATUS_BADGE[task.status]}
                          >
                            {task.status === 'SUBMITTED'
                              ? 'Pending Review'
                              : formatEnum(task.status)}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                          {`${task.submissionsCount} version${
                            task.submissionsCount === 1 ? '' : 's'
                          } (v${task.latestSubmissionVersion ?? 1})`}
                        </td>
                        <td className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                          {task.latestSubmittedAt
                            ? formatDate(task.latestSubmittedAt)
                            : formatDate(task.updatedAt)}
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <Link
                            href={`/supervisor/submissions/${encodeURIComponent(task.id)}`}
                            className={buttonVariants({
                              variant:
                                task.status === 'SUBMITTED'
                                  ? 'primary'
                                  : 'outline',
                              size: 'sm',
                            })}
                          >
                            {task.status === 'SUBMITTED'
                              ? 'Review'
                              : 'View Submission'}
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
                {pagination.totalItems} submitted task
                {pagination.totalItems === 1 ? '' : 's'})
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasPrevPage || isLoading}
                  onClick={() => setPage(pagination.page - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasNextPage || isLoading}
                  onClick={() => setPage(pagination.page + 1)}
                >
                  Next
                </Button>
              </div>
            </CardFooter>
          )}
        </Card>
      </div>
    </RoleGuard>
  );
}
