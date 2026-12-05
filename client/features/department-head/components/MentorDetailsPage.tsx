'use client';

import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { LoadingSpinner, PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  useMentorAssignedStudents,
  useMentorDetails,
} from '../hooks/useMentorManagement';
import type {
  MentorAccountStatus,
  MentorAssignmentStatus,
} from '../types/mentor-management.types';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';

const PAGE_SIZE = 10;

const ASSIGNMENT_STATUS_OPTIONS = [
  { value: 'CURRENT', label: 'Current assignments' },
  { value: 'ALL', label: 'All assignment statuses' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'TERMINATED', label: 'Terminated' },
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
  if (status === 'ASSIGNED') return 'primary';
  if (status === 'TERMINATED') return 'destructive';
  return 'outline';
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
          <Badge variant={accountStatusVariant(mentor.status)}>
            {accountStatusLabel(mentor.status)}
          </Badge>
        </div>
      </header>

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
                  <p className="text-sm font-medium text-foreground">
                    Capacity policy not configured
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    No maximum is set, so availability cannot be assessed.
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

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Assigned Students</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Current assignments are shown by default. You can include past assignment statuses.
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
            label="Academic year"
            placeholder="e.g. 2026/27"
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
                    <th scope="col" className="px-4 py-3 font-medium">Assignment status</th>
                    <th scope="col" className="px-4 py-3 font-medium">Company / Period</th>
                    <th scope="col" className="px-4 py-3 font-medium">Assignment record</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {assignments.map((item) => (
                    <tr key={item.placementId}>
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
                        <p className="text-foreground">{item.assignment.academicYear}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Batch {item.student.batch}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-muted-foreground">
                        {item.student.cgpa ?? 'Not recorded'}
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={assignmentStatusVariant(item.assignment.status)}>
                          {item.assignment.status.charAt(0) +
                            item.assignment.status.slice(1).toLowerCase()}
                        </Badge>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-foreground">{item.company.name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDate(item.assignment.startDate)} – {formatDate(item.assignment.endDate)}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        {item.assignment.assignmentLetterUrl ? (
                          <a
                            className={buttonVariants({ variant: 'outline', size: 'sm' })}
                            href={item.assignment.assignmentLetterUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            View letter
                          </a>
                        ) : (
                          <span className="text-muted-foreground">Not provided</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <p>
                Showing {assignments.length} of {pagination?.totalItems ?? assignments.length} assignments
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
