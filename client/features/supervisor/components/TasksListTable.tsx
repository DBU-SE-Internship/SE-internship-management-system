'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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
import { useAssignedStudents } from '../hooks/useAssignedStudents';
import { useSupervisorTasks } from '../hooks/useSupervisorTasks';
import type {
  AssignedStudentListItem,
  SupervisorTaskListItem,
  SupervisorTaskStatus,
} from '../types/supervisor.types';

interface TasksListTableProps {
  tasks: SupervisorTaskListItem[];
  students: AssignedStudentListItem[];
  pagination: PaginationMeta | null;
  search: string;
  studentFilter: string;
  statusFilter: SupervisorTaskStatus | '';
  isLoading: boolean;
  onSearchChange: (value: string) => void;
  onStudentFilterChange: (value: string) => void;
  onStatusFilterChange: (value: SupervisorTaskStatus | '') => void;
  onPageChange: (page: number) => void;
}

const TASK_STATUS_BADGE: Record<SupervisorTaskStatus, BadgeVariant> = {
  ASSIGNED: 'primary',
  SUBMITTED: 'warning',
  REVIEWED: 'success',
  RETURNED: 'secondary',
  CANCELLED: 'outline',
};

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'SUBMITTED', label: 'Submitted (Pending Review)' },
  { value: 'REVIEWED', label: 'Reviewed' },
  { value: 'RETURNED', label: 'Returned for Revision' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export function TasksListTable({
  tasks,
  students,
  pagination,
  search,
  studentFilter,
  statusFilter,
  isLoading,
  onSearchChange,
  onStudentFilterChange,
  onStatusFilterChange,
  onPageChange,
}: TasksListTableProps) {
  const studentOptions = [
    { value: '', label: 'All Students' },
    ...students.map((s) => ({
      value: s.studentId,
      label: `${s.studentName} (${s.studentIdentifier})`,
    })),
  ];

  return (
    <Card>
      <CardHeader className="gap-4 border-b border-border pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Workplace Tasks</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Manage assigned internship tasks, inspect resubmissions, and score
              completed work.
            </p>
          </div>
          <Link
            href="/supervisor/tasks/create"
            className={buttonVariants({ variant: 'primary', size: 'sm' })}
          >
            + Assign New Task
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Input
            placeholder="Search task, project, or student..."
            aria-label="Search tasks"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          <Select
            aria-label="Filter by student"
            options={studentOptions}
            value={studentFilter}
            onChange={(e) => onStudentFilterChange(e.target.value)}
          />
          <Select
            aria-label="Filter by task status"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as SupervisorTaskStatus | '')
            }
          />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading && tasks.length === 0 ? (
          <PageLoader message="Loading workplace tasks..." />
        ) : tasks.length === 0 ? (
          <EmptyState
            title="No tasks found"
            description={
              search || studentFilter || statusFilter
                ? 'Try clearing your search or filters.'
                : 'You have not assigned any workplace tasks yet.'
            }
            action={
              <Link
                href="/supervisor/tasks/create"
                className={buttonVariants({ variant: 'primary', size: 'sm' })}
              >
                Create First Task
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/60 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-6 py-3 font-semibold">Task</th>
                  <th className="px-6 py-3 font-semibold">Student</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold">Submissions</th>
                  <th className="px-6 py-3 font-semibold">Score</th>
                  <th className="px-6 py-3 font-semibold">Due Date</th>
                  <th className="px-6 py-3 text-right font-semibold">Action</th>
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
                            <Badge variant="outline">{task.projectName}</Badge>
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
                      <Badge variant={TASK_STATUS_BADGE[task.status]}>
                        {formatEnum(task.status)}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                      {task.submissionsCount === 0
                        ? 'None yet'
                        : `${task.submissionsCount} version${
                            task.submissionsCount === 1 ? '' : 's'
                          } (v${task.latestSubmissionVersion ?? 1})`}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-foreground">
                      {task.status === 'CANCELLED' ? (
                        <span className="text-xs font-normal text-muted-foreground">
                          Excluded
                        </span>
                      ) : task.awardedScore !== null ? (
                        `${task.awardedScore} / ${task.maxScore}`
                      ) : (
                        <span className="text-xs font-normal text-muted-foreground">
                          — / {task.maxScore}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                      {task.dueDate ? formatDate(task.dueDate) : 'No deadline'}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <Link
                        href={`/supervisor/tasks/${encodeURIComponent(task.id)}`}
                        className={buttonVariants({ variant: 'outline', size: 'sm' })}
                      >
                        {task.status === 'SUBMITTED' ? 'Review' : 'Details'}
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
            {pagination.totalItems} total task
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

export function SupervisorTasksClient() {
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
  } = useSupervisorTasks(initialStudentId);

  const { students } = useAssignedStudents();

  return (
    <RoleGuard allowedRoles={['SUPERVISOR']}>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Task Management &amp; Reviews
            </h1>
            <p className="text-sm text-muted-foreground">
              Assign workplace tasks, review resubmissions, provide feedback, and
              score deliverables.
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
          <Alert variant="error" title="Unable to load workplace tasks">
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={() => void refresh()}>
                Retry
              </Button>
            </div>
          </Alert>
        )}

        <TasksListTable
          tasks={tasks}
          students={students}
          pagination={pagination}
          search={search}
          studentFilter={studentFilter}
          statusFilter={statusFilter}
          isLoading={isLoading}
          onSearchChange={handleSearchChange}
          onStudentFilterChange={handleStudentFilterChange}
          onStatusFilterChange={handleStatusFilterChange}
          onPageChange={setPage}
        />
      </div>
    </RoleGuard>
  );
}
