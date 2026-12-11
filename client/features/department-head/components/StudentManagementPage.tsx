'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { LoadingSpinner, PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { YearPicker } from '@/components/ui/year-picker';
import { cn, formatEnum } from '@/lib/utils';
import { useDepartmentHeadStudents } from '../hooks/useStudentManagement';
import { updateStudentAccountStatus } from '../api/student-management.api';
import type {
  DepartmentHeadStudent,
  StudentAssignmentFilter,
} from '../types/student-management.types';
import { AssignMentorDialog } from './AssignMentorDialog';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';
import {
  PlacementAdjustmentDialog,
  type PlacementAdjustmentMode,
} from './PlacementAdjustmentDialog';

const PAGE_SIZE = 10;
const DEFAULT_ACADEMIC_YEAR = String(new Date().getFullYear() - 4);

const ASSIGNMENT_OPTIONS = [
  { value: 'ALL', label: 'All students' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'NOT_ASSIGNED', label: 'Not assigned' },
];

function assignmentVariant(status: DepartmentHeadStudent['mentorAssignmentStatus']) {
  return status === 'ASSIGNED' ? 'success' : 'outline';
}

function hasActivePlacement(student: DepartmentHeadStudent): boolean {
  return (
    student.placement?.status === 'ASSIGNED' ||
    student.placement?.status === 'ACTIVE'
  );
}

function SummaryCard({
  title,
  value,
  isLoading,
}: {
  title: string;
  value: number | undefined;
  isLoading: boolean;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <LoadingSpinner label={`Loading ${title.toLowerCase()}`} />
        ) : (
          <p className="text-3xl font-semibold text-foreground">{value ?? '—'}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function StudentManagementPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [academicYearInput, setAcademicYearInput] = useState(
    DEFAULT_ACADEMIC_YEAR
  );
  const [academicYear, setAcademicYear] = useState(DEFAULT_ACADEMIC_YEAR);
  const [assignmentFilter, setAssignmentFilter] =
    useState<StudentAssignmentFilter>('ALL');
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] =
    useState<DepartmentHeadStudent | null>(null);
  const [selectedPlacementAdjustment, setSelectedPlacementAdjustment] =
    useState<{
      student: DepartmentHeadStudent;
      mode: PlacementAdjustmentMode;
    } | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [accountStatusError, setAccountStatusError] = useState<string | null>(null);
  const [updatingAccountId, setUpdatingAccountId] = useState<string | null>(null);
  const filters = {
    page,
    limit: PAGE_SIZE,
    mentorAssignmentStatus: assignmentFilter,
    ...(search ? { search } : {}),
    ...(academicYear ? { academicYear } : {}),
  };
  const {
    students,
    pagination,
    overview,
    isLoading,
    errorMessage,
    refresh,
  } = useDepartmentHeadStudents(filters);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setAcademicYear(academicYearInput.trim());
    setSuccessMessage(null);
  }

  function clearFilters() {
    setSearchInput('');
    setSearch('');
    setAcademicYearInput('');
    setAcademicYear('');
    setAssignmentFilter('ALL');
    setPage(1);
    setSuccessMessage(null);
  }

  function handleAssigned() {
    setSelectedStudent(null);
    setSuccessMessage('Mentor assigned successfully.');
    refresh();
  }

  function handlePlacementUpdated(message: string) {
    setSelectedPlacementAdjustment(null);
    setSuccessMessage(message);
    refresh();
  }

  async function handleAccountStatusChange(student: DepartmentHeadStudent) {
    const status = student.accountStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const action = status === 'ACTIVE' ? 'activate' : 'deactivate';
    if (!window.confirm(`Are you sure you want to ${action} ${student.fullName}?`)) {
      return;
    }

    setAccountStatusError(null);
    setSuccessMessage(null);
    setUpdatingAccountId(student.id);
    try {
      await updateStudentAccountStatus(student.studentId, status);
      setSuccessMessage(
        `${student.fullName}'s account is now ${status.toLowerCase()}.`
      );
      refresh();
    } catch (error: unknown) {
      setAccountStatusError(
        error instanceof Error ? error.message : 'Unable to update student account status.'
      );
    } finally {
      setUpdatingAccountId(null);
    }
  }

  const hasFilters =
    Boolean(search) || Boolean(academicYear) || assignmentFilter !== 'ALL';

  return (
    <div className="space-y-6">
      <div>
        <DepartmentHeadBackLink href="/department-head" label="dashboard" />
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Student Management
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review student profiles and assign available academic mentors.
        </p>
      </div>

      <section
        aria-label="Student and mentor assignment summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryCard
          title="Total students"
          value={overview?.totalStudents}
          isLoading={isLoading}
        />
        <SummaryCard
          title="Assigned students"
          value={overview?.assignedStudents}
          isLoading={isLoading}
        />
        <SummaryCard
          title="Not assigned"
          value={overview?.unassignedStudents}
          isLoading={isLoading}
        />
        <SummaryCard
          title="Available mentors"
          value={overview?.availableMentors}
          isLoading={isLoading}
        />
      </section>

      {successMessage && (
        <Alert variant="success" title="Student management updated">
          {successMessage}
        </Alert>
      )}
      {accountStatusError && (
        <Alert variant="error" title="Could not update student account">
          {accountStatusError}
        </Alert>
      )}

      <form
        onSubmit={applyFilters}
        className="grid items-end gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_minmax(180px,0.8fr)_minmax(180px,0.8fr)_auto_auto]"
      >
        <Input
          label="Search students"
          placeholder="Search by student name or ID"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <YearPicker
          label="Academic year / batch"
          value={academicYearInput}
          onChange={setAcademicYearInput}
          clearable
          emptyLabel="All years"
        />
        <Select
          label="Mentor assignment"
          options={ASSIGNMENT_OPTIONS}
          value={assignmentFilter}
          onChange={(event) => {
            setAssignmentFilter(event.target.value as StudentAssignmentFilter);
            setPage(1);
          }}
        />
        <Button type="submit" variant="outline">
          Apply filters
        </Button>
        <Button type="button" variant="ghost" onClick={clearFilters}>
          Clear
        </Button>
      </form>

      {errorMessage ? (
        <Alert variant="error" title="Could not load student records">
          <p>{errorMessage}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
            Retry
          </Button>
        </Alert>
      ) : isLoading ? (
        <PageLoader message="Loading registered students..." />
      ) : students.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              title={hasFilters ? 'No matching students' : 'No registered students'}
              description={
                hasFilters
                  ? 'Try changing your search or filters.'
                  : 'Registered students will appear here.'
              }
              action={
                hasFilters ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[1420px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Student</th>
                  <th scope="col" className="px-4 py-3 font-medium">Gender</th>
                  <th scope="col" className="px-4 py-3 font-medium">CGPA</th>
                  <th scope="col" className="px-4 py-3 font-medium">Year / Batch</th>
                  <th scope="col" className="px-4 py-3 font-medium">Internship placement</th>
                  <th scope="col" className="px-4 py-3 font-medium">Mentor</th>
                  <th scope="col" className="px-4 py-3 font-medium">Assignment</th>
                  <th scope="col" className="px-4 py-3 font-medium">Student status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Account status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {students.map((student) => (
                  <tr key={student.id} className="align-middle">
                    <td className="px-4 py-4">
                      <p className="font-medium text-foreground">{student.fullName}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {student.studentId}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {student.gender ? formatEnum(student.gender) : 'Not recorded'}
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {student.cgpa ?? 'Not recorded'}
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {student.academicYear || '—'}
                    </td>
                    <td className="px-4 py-4">
                      {student.placement ? (
                        hasActivePlacement(student) ? (
                          <>
                            <p className="font-medium text-foreground">
                              {student.placement.companyName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {student.placement.internshipTitle ??
                                'Internship title unavailable'}
                            </p>
                          </>
                        ) : (
                          <>
                            <Badge variant="outline">Unassigned</Badge>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Previous: {student.placement.companyName} ·{' '}
                              {student.placement.internshipTitle ??
                                'Internship title unavailable'}
                            </p>
                          </>
                        )
                      ) : (
                        <span className="text-muted-foreground">Not allocated</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-foreground">
                      {student.assignedMentor?.name ?? 'Not assigned'}
                    </td>
                    <td className="px-4 py-4">
                      <Badge variant={assignmentVariant(student.mentorAssignmentStatus)}>
                        {student.mentorAssignmentStatus === 'ASSIGNED'
                          ? 'Assigned'
                          : 'Not assigned'}
                      </Badge>
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {formatEnum(student.studentStatus)}
                    </td>
                    <td className="px-4 py-4">
                      <Badge
                        variant={
                          student.accountStatus === 'ACTIVE'
                            ? 'success'
                            : student.accountStatus === 'INACTIVE'
                              ? 'warning'
                              : 'outline'
                        }
                      >
                        {formatEnum(student.accountStatus)}
                      </Badge>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Link
                          className={cn(
                            buttonVariants({ variant: 'outline', size: 'sm' })
                          )}
                          href={`/department-head/students/${encodeURIComponent(student.studentId)}`}
                        >
                          View
                        </Link>
                        {student.mentorAssignmentStatus === 'NOT_ASSIGNED' && (
                          <Button
                            size="sm"
                            onClick={() => setSelectedStudent(student)}
                          >
                            Assign mentor
                          </Button>
                        )}
                        {student.placement && hasActivePlacement(student) && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setSelectedPlacementAdjustment({
                                  student,
                                  mode: 'change',
                                })
                              }
                            >
                              Change Assigned Internship
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() =>
                                setSelectedPlacementAdjustment({
                                  student,
                                  mode: 'unassign',
                                })
                              }
                            >
                              Unassign Student
                            </Button>
                          </>
                        )}
                        {!hasActivePlacement(student) && (
                          <Button
                            size="sm"
                            onClick={() =>
                              setSelectedPlacementAdjustment({
                                student,
                                mode: 'assign',
                              })
                            }
                          >
                            Assign Internship
                          </Button>
                        )}
                        {(student.accountStatus === 'ACTIVE' ||
                          student.accountStatus === 'INACTIVE') && (
                          <Button
                            size="sm"
                            variant={
                              student.accountStatus === 'ACTIVE'
                                ? 'destructive'
                                : 'outline'
                            }
                            disabled={updatingAccountId === student.id}
                            isLoading={updatingAccountId === student.id}
                            onClick={() => void handleAccountStatusChange(student)}
                          >
                            {student.accountStatus === 'ACTIVE'
                              ? 'Deactivate'
                              : 'Activate'}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Showing {students.length} of {pagination?.totalItems ?? 0} students
            </p>
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      {selectedStudent && (
        <AssignMentorDialog
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          onAssigned={handleAssigned}
        />
      )}
      {selectedPlacementAdjustment && (
        <PlacementAdjustmentDialog
          student={selectedPlacementAdjustment.student}
          mode={selectedPlacementAdjustment.mode}
          onClose={() => setSelectedPlacementAdjustment(null)}
          onComplete={handlePlacementUpdated}
        />
      )}
    </div>
  );
}
