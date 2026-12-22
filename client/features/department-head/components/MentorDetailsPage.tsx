'use client';

import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { LoadingSpinner, PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { requestPasswordReset } from '@/features/auth';
import {
  updateMentorAccountStatus,
  updateMentorCapacity,
} from '../api/mentor-management.api';
import {
  useMentorAssignedStudents,
  useMentorDetails,
} from '../hooks/useMentorManagement';
import type {
  MentorAccountStatus,
  MentorAvailabilityStatus,
  MentorAssignmentStatus,
} from '../types/mentor-management.types';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';

const PAGE_SIZE = 10;
const MAX_MENTOR_CAPACITY = 2_147_483_647;

const ASSIGNMENT_STATUS_OPTIONS = [
  { value: 'CURRENT', label: 'Current assignments' },
  { value: 'ALL', label: 'All assignment statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'ENDED', label: 'Ended' },
];

function accountStatusLabel(status: MentorAccountStatus): string {
  if (status === 'PENDING_PASSWORD_CHANGE') return 'Pending password change';
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function accountStatusVariant(status: MentorAccountStatus) {
  if (status === 'ACTIVE') return 'success';
  if (status === 'INACTIVE') return 'warning';
  return 'outline';
}

function assignmentStatusVariant(status: MentorAssignmentStatus) {
  if (status === 'ACTIVE') return 'success';
  return 'outline';
}

function availabilityLabel(status: MentorAvailabilityStatus): string {
  switch (status) {
    case 'NO_LIMIT':
      return 'No limit';
    case 'AVAILABLE':
      return 'Available';
    case 'AT_CAPACITY':
      return 'At capacity';
    case 'OVER_CAPACITY':
      return 'Over capacity';
  }
}

function availabilityVariant(status: MentorAvailabilityStatus) {
  if (status === 'AVAILABLE' || status === 'NO_LIMIT') return 'success';
  if (status === 'OVER_CAPACITY') return 'destructive';
  return 'warning';
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString();
}

interface MentorDetailsPageProps {
  mentorId: string;
}

export function MentorDetailsPage({ mentorId }: MentorDetailsPageProps) {
  const [studentSearchInput, setStudentSearchInput] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [academicYearInput, setAcademicYearInput] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [assignmentStatusFilter, setAssignmentStatusFilter] = useState<
    'CURRENT' | 'ALL' | MentorAssignmentStatus
  >('CURRENT');
  const [page, setPage] = useState(1);
  const [capacityEnabledOverride, setCapacityEnabledOverride] = useState<
    boolean | null
  >(null);
  const [maximumStudentsOverride, setMaximumStudentsOverride] = useState<
    string | null
  >(null);
  const [capacitySaving, setCapacitySaving] = useState(false);
  const [accountActionFeedback, setAccountActionFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);
  const [pendingAccountAction, setPendingAccountAction] = useState<
    'status' | 'password' | null
  >(null);
  const [capacityFeedback, setCapacityFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);
  const {
    mentor,
    workload,
    isLoading: isMentorLoading,
    errorMessage: mentorError,
    refresh: refreshMentor,
  } = useMentorDetails(mentorId);
  const {
    assignments,
    pagination,
    isLoading: areAssignmentsLoading,
    errorMessage: assignmentsError,
    refresh: refreshAssignments,
  } = useMentorAssignedStudents(mentorId, {
    page,
    limit: PAGE_SIZE,
    ...(studentSearch ? { search: studentSearch } : {}),
    ...(academicYear ? { academicYear } : {}),
    ...(assignmentStatusFilter === 'CURRENT'
      ? { currentOnly: true }
      : assignmentStatusFilter === 'ALL'
        ? {}
        : { status: assignmentStatusFilter }),
  });
  const capacityEnabled =
    capacityEnabledOverride ?? workload?.availability.capacityEnabled ?? false;
  const maximumStudentsInput =
    maximumStudentsOverride ??
    (workload?.availability.maximumStudents === null ||
    workload?.availability.maximumStudents === undefined
      ? ''
      : String(workload.availability.maximumStudents));
  const maximumStudentsValue = Number(maximumStudentsInput);
  const capacityValidationError =
    capacityEnabled &&
    (!Number.isSafeInteger(maximumStudentsValue) ||
      maximumStudentsValue < 1 ||
      maximumStudentsValue > MAX_MENTOR_CAPACITY)
      ? `Enter a whole-number capacity from 1 to ${MAX_MENTOR_CAPACITY}.`
      : undefined;

  async function saveMentorCapacity() {
    if (!workload) return;
    if (capacityValidationError) {
      setCapacityFeedback({ variant: 'error', message: capacityValidationError });
      return;
    }

    setCapacitySaving(true);
    setCapacityFeedback(null);
    try {
      const result = await updateMentorCapacity(mentorId, {
        capacityEnabled,
        ...(capacityEnabled ? { maximumStudents: maximumStudentsValue } : {}),
      });
      setCapacityEnabledOverride(result.availability.capacityEnabled);
      setMaximumStudentsOverride(
        result.availability.maximumStudents === null
          ? ''
          : String(result.availability.maximumStudents)
      );
      setCapacityFeedback({
        variant: 'success',
        message: 'Mentor capacity settings were updated.',
      });
      refreshMentor();
    } catch (error: unknown) {
      setCapacityFeedback({
        variant: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to update mentor capacity settings.',
      });
    } finally {
      setCapacitySaving(false);
    }
  }

  function applyStudentFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setStudentSearch(studentSearchInput.trim());
    setAcademicYear(academicYearInput.trim());
  }

  function clearStudentFilters() {
    setStudentSearchInput('');
    setStudentSearch('');
    setAcademicYearInput('');
    setAcademicYear('');
    setAssignmentStatusFilter('CURRENT');
    setPage(1);
  }

  async function handleAccountStatusChange() {
    if (
      !mentor ||
      (mentor.status !== 'ACTIVE' && mentor.status !== 'INACTIVE')
    ) {
      return;
    }

    const status = mentor.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const action = status === 'INACTIVE' ? 'suspend' : 'activate';
    if (!window.confirm(`Are you sure you want to ${action} ${mentor.name}'s account?`)) {
      return;
    }

    setAccountActionFeedback(null);
    setPendingAccountAction('status');
    try {
      await updateMentorAccountStatus(mentor.id, status);
      setAccountActionFeedback({
        variant: 'success',
        message: `${mentor.name}'s account is now ${status.toLowerCase()}.`,
      });
      refreshMentor();
    } catch (error: unknown) {
      setAccountActionFeedback({
        variant: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to update the mentor account status.',
      });
    } finally {
      setPendingAccountAction(null);
    }
  }

  async function handlePasswordResetRequest() {
    if (!mentor) return;
    if (!window.confirm(`Send password reset instructions to ${mentor.email}?`)) {
      return;
    }

    setAccountActionFeedback(null);
    setPendingAccountAction('password');
    try {
      await requestPasswordReset(mentor.email);
      setAccountActionFeedback({
        variant: 'success',
        message: `If an account exists for ${mentor.email}, password reset instructions will be sent.`,
      });
    } catch (error: unknown) {
      setAccountActionFeedback({
        variant: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to request password reset instructions.',
      });
    } finally {
      setPendingAccountAction(null);
    }
  }

  if (isMentorLoading) {
    return <PageLoader message="Loading mentor details..." />;
  }

  if (!mentor) {
    return (
      <div className="space-y-4">
        <DepartmentHeadBackLink href="/department-head/mentors" label="mentors" />
        <Alert variant="error" title="Could not load mentor details">
          <p>{mentorError ?? 'The requested academic mentor was not found.'}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={refreshMentor}>
            Retry
          </Button>
        </Alert>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-6">
      <header>
        <DepartmentHeadBackLink href="/department-head/mentors" label="mentors" />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {mentor.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Academic mentor profile and assigned student overview.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={accountStatusVariant(mentor.status)}>
              {accountStatusLabel(mentor.status)}
            </Badge>
            <Button
              type="button"
              size="sm"
              variant={mentor.status === 'ACTIVE' ? 'destructive' : 'outline'}
              disabled={
                pendingAccountAction !== null ||
                (mentor.status !== 'ACTIVE' && mentor.status !== 'INACTIVE')
              }
              isLoading={pendingAccountAction === 'status'}
              onClick={() => void handleAccountStatusChange()}
            >
              {mentor.status === 'ACTIVE'
                ? 'Suspend account'
                : mentor.status === 'INACTIVE'
                  ? 'Activate account'
                  : 'Account pending setup'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pendingAccountAction !== null}
              isLoading={pendingAccountAction === 'password'}
              onClick={() => void handlePasswordResetRequest()}
            >
              Reset password
            </Button>
          </div>
        </div>
      </header>

      {accountActionFeedback && (
        <Alert
          variant={accountActionFeedback.variant}
          title={
            accountActionFeedback.variant === 'success'
              ? 'Account action completed'
              : 'Account action failed'
          }
        >
          {accountActionFeedback.message}
        </Alert>
      )}

      {mentorError && (
        <Alert variant="warning" title="Workload information unavailable">
          <p>{mentorError}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={refreshMentor}>
            Retry
          </Button>
        </Alert>
      )}

      <section className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Mentor Information</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Full name
                </dt>
                <dd className="mt-1 text-sm text-foreground">{mentor.name}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Academic title
                </dt>
                <dd className="mt-1 text-sm text-foreground">{mentor.title}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Staff ID
                </dt>
                <dd className="mt-1 text-sm text-foreground">{mentor.staffId}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Email
                </dt>
                <dd className="mt-1 break-all text-sm text-foreground">{mentor.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Phone
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {mentor.phoneNumber || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Account created
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {formatDate(mentor.account.createdAt)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Provisioned by
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {mentor.account.provisionedBy
                    ? `${mentor.account.provisionedBy.name} · ${mentor.account.provisionedBy.email}`
                    : 'Not available'}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Workload Overview</CardTitle>
          </CardHeader>
          <CardContent>
            {workload ? (
              <>
                <p className="text-4xl font-semibold text-foreground">
                  {workload.currentlyAssignedStudents}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Currently assigned students
                </p>
                <div className="mt-5 border-t border-border pt-4">
                  <Badge variant={availabilityVariant(workload.availability.status)}>
                    {availabilityLabel(workload.availability.status)}
                  </Badge>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {workload.availability.capacityEnabled &&
                    workload.availability.maximumStudents !== null
                      ? `${workload.currentlyAssignedStudents} of ${workload.availability.maximumStudents} students`
                      : 'No maximum student count is enforced.'}
                  </p>
                </div>
              </>
            ) : mentorError ? (
              <p className="text-sm text-muted-foreground">
                Workload could not be retrieved.
              </p>
            ) : (
              <LoadingSpinner label="Loading mentor workload" />
            )}
          </CardContent>
        </Card>
      </section>

      <section>
        <Card>
          <CardHeader>
            <CardTitle>Mentor Capacity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label
              htmlFor="mentor-capacity-enabled"
              className="flex items-start gap-3"
            >
              <input
                id="mentor-capacity-enabled"
                type="checkbox"
                className="mt-1 h-4 w-4 accent-primary"
                checked={capacityEnabled}
                disabled={!workload || capacitySaving}
                onChange={(event) => {
                  setCapacityEnabledOverride(event.target.checked);
                  setCapacityFeedback(null);
                  if (!event.target.checked) {
                    setMaximumStudentsOverride(
                      workload?.availability.maximumStudents === null ||
                      workload?.availability.maximumStudents === undefined
                        ? ''
                        : String(workload.availability.maximumStudents)
                    );
                  }
                }}
              />
              <span>
                <span className="block text-sm font-medium text-foreground">
                  Enable maximum student capacity
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  Off means no limit. The saved maximum is retained while disabled.
                </span>
              </span>
            </label>

            <div className="max-w-xs">
              <Input
                label="Maximum students"
                type="number"
                min={1}
                max={MAX_MENTOR_CAPACITY}
                step={1}
                value={maximumStudentsInput}
                disabled={!capacityEnabled || !workload || capacitySaving}
                onChange={(event) => {
                  setMaximumStudentsOverride(event.target.value);
                  setCapacityFeedback(null);
                }}
                error={capacityValidationError}
                hint={
                  capacityEnabled && workload
                    ? `Current workload: ${workload.currentlyAssignedStudents}. The maximum cannot be lower than this.`
                    : 'Enable capacity to set a maximum; the remembered value will be used.'
                }
              />
            </div>

            {capacityFeedback && (
              <Alert
                variant={capacityFeedback.variant}
                title={
                  capacityFeedback.variant === 'success'
                    ? 'Capacity updated'
                    : 'Capacity update failed'
                }
              >
                {capacityFeedback.message}
              </Alert>
            )}

            <Button
              type="button"
              isLoading={capacitySaving}
              disabled={!workload || Boolean(capacityValidationError)}
              onClick={() => void saveMentorCapacity()}
            >
              Save capacity settings
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Assigned Students</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Current mentor assignments are shown by default. You can include ended assignment history.
          </p>
        </div>

        <form
          onSubmit={applyStudentFilters}
          className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_180px_230px_auto]"
        >
          <Input
            label="Search students"
            placeholder="Search by name or student ID"
            value={studentSearchInput}
            onChange={(event) => setStudentSearchInput(event.target.value)}
          />
          <Input
            label="Academic year / batch"
            placeholder="e.g. 2022"
            value={academicYearInput}
            onChange={(event) => setAcademicYearInput(event.target.value)}
          />
          <Select
            label="Assignment status"
            options={ASSIGNMENT_STATUS_OPTIONS}
            value={assignmentStatusFilter}
            onChange={(event) => {
              setAssignmentStatusFilter(
                event.target.value as 'CURRENT' | 'ALL' | MentorAssignmentStatus
              );
              setPage(1);
            }}
          />
          <Button type="submit" variant="outline">Apply filters</Button>
        </form>

        {assignmentsError ? (
          <Alert variant="error" title="Could not load assigned students">
            <p>{assignmentsError}</p>
            <Button
              className="mt-3"
              size="sm"
              variant="outline"
              onClick={refreshAssignments}
            >
              Retry
            </Button>
          </Alert>
        ) : areAssignmentsLoading ? (
          <PageLoader message="Loading assigned students..." />
        ) : assignments.length === 0 ? (
          <EmptyState
            title={pagination?.totalItems === 0 ? 'No assigned students' : 'No matching students'}
            description={
              pagination?.totalItems === 0
                ? 'Students assigned to this mentor will appear here.'
                : 'Try changing your search, academic year, or assignment status.'
            }
            action={
              studentSearch || academicYear || assignmentStatusFilter !== 'CURRENT' ? (
                <Button variant="outline" onClick={clearStudentFilters}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Student</th>
                    <th scope="col" className="px-4 py-3 font-medium">Department / Program</th>
                    <th scope="col" className="px-4 py-3 font-medium">Year / Batch</th>
                    <th scope="col" className="px-4 py-3 font-medium">CGPA</th>
                    <th scope="col" className="px-4 py-3 font-medium">Mentor assignment</th>
                    <th scope="col" className="px-4 py-3 font-medium">Assignment dates</th>
                    <th scope="col" className="px-4 py-3 font-medium">Assigned by</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {assignments.map((item) => (
                    <tr key={item.assignmentId}>
                      <td className="px-4 py-4">
                        <p className="font-medium text-foreground">{item.student.name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.student.studentId}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-foreground">{item.student.department}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.student.program}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-foreground">{item.student.batch}</p>
                      </td>
                      <td className="px-4 py-4 text-muted-foreground">
                        {item.student.cgpa ?? 'Not recorded'}
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={assignmentStatusVariant(item.assignment.status)}>
                          {item.assignment.status === 'ACTIVE' ? 'Active' : 'Ended'}
                        </Badge>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-foreground">
                          Assigned {formatDate(item.assignment.assignedAt)}
                        </p>
                        {item.assignment.endedAt && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Ended {formatDate(item.assignment.endedAt)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-foreground">
                          {item.assignment.assignedBy.name}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <p>
                Showing {assignments.length} of {pagination?.totalItems ?? assignments.length} mentor assignments
              </p>
              <nav aria-label="Assigned students pagination" className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pagination?.hasPrevPage}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </Button>
                <span>
                  Page {pagination?.page ?? page} of {pagination?.totalPages ?? 1}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pagination?.hasNextPage}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </Button>
              </nav>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
