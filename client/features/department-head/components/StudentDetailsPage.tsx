'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requestPasswordReset } from '@/features/auth';
import { formatEnum } from '@/lib/utils';
import { updateStudentAccountStatus } from '../api/student-management.api';
import { useDepartmentHeadStudent } from '../hooks/useStudentManagement';
import type { DepartmentHeadStudentProfile } from '../types/student-management.types';
import { AssignMentorDialog } from './AssignMentorDialog';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';
import { StudentGradeCard } from '@/features/grading/components/StudentGradeCard';

function ProfileField({
  label,
  value,
}: {
  label: string;
  value: string | number | null;
}) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="break-words text-sm font-medium text-foreground">
        {value ?? 'Not recorded'}
      </dd>
    </div>
  );
}

function AssignmentStatusBadge({
  student,
}: {
  student: DepartmentHeadStudentProfile;
}) {
  return (
    <Badge
      variant={student.mentorAssignmentStatus === 'ASSIGNED' ? 'success' : 'outline'}
    >
      {student.mentorAssignmentStatus === 'ASSIGNED' ? 'Assigned' : 'Not assigned'}
    </Badge>
  );
}

export function StudentDetailsPage({ studentId }: { studentId: string }) {
  const { student, isLoading, errorMessage, refresh } =
    useDepartmentHeadStudent(studentId);
  const [isAssignmentDialogOpen, setIsAssignmentDialogOpen] = useState(false);
  const [assignmentNotice, setAssignmentNotice] = useState<string | null>(null);
  const [accountActionFeedback, setAccountActionFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);
  const [pendingAccountAction, setPendingAccountAction] = useState<
    'status' | 'password' | null
  >(null);

  function handleAssignmentComplete() {
    setAssignmentNotice(
      student?.mentorAssignmentStatus === 'ASSIGNED'
        ? "The student's mentor was changed successfully."
        : 'An academic mentor was assigned successfully.'
    );
    setIsAssignmentDialogOpen(false);
    refresh();
  }

  async function handleAccountStatusChange() {
    if (
      !student ||
      (student.accountStatus !== 'ACTIVE' &&
        student.accountStatus !== 'INACTIVE')
    ) {
      return;
    }

    const status = student.accountStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const action = status === 'INACTIVE' ? 'suspend' : 'activate';
    if (!window.confirm(`Are you sure you want to ${action} ${student.fullName}'s account?`)) {
      return;
    }

    setAccountActionFeedback(null);
    setPendingAccountAction('status');
    try {
      await updateStudentAccountStatus(student.studentId, status);
      setAccountActionFeedback({
        variant: 'success',
        message: `${student.fullName}'s account is now ${status.toLowerCase()}.`,
      });
      refresh();
    } catch (error: unknown) {
      setAccountActionFeedback({
        variant: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to update the student account status.',
      });
    } finally {
      setPendingAccountAction(null);
    }
  }

  async function handlePasswordResetRequest() {
    if (!student) return;
    if (!window.confirm(`Send password reset instructions to ${student.email}?`)) {
      return;
    }

    setAccountActionFeedback(null);
    setPendingAccountAction('password');
    try {
      await requestPasswordReset(student.email);
      setAccountActionFeedback({
        variant: 'success',
        message: `If an account exists for ${student.email}, password reset instructions will be sent.`,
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

  return (
    <div className="space-y-6">
      <div>
        <DepartmentHeadBackLink href="/department-head/students" label="students" />
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Student Profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Personal, academic, and mentor assignment information.
        </p>
      </div>

      {isLoading ? (
        <PageLoader message="Loading student profile..." />
      ) : errorMessage ? (
        <Alert variant="error" title="Could not load student profile">
          <p>{errorMessage}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
            Retry
          </Button>
        </Alert>
      ) : !student ? (
        <EmptyState
          title="Student profile not found"
          description="The student record may have been removed or the ID is incorrect."
        />
      ) : (
        <>
          {assignmentNotice && (
            <Alert variant="success" title="Mentor assignment updated">
              {assignmentNotice}
            </Alert>
          )}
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
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardTitle>{student.fullName}</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Student ID: {student.studentId}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={student.studentStatus === 'ACTIVE' ? 'success' : 'warning'}
                  >
                    {formatEnum(student.studentStatus)}
                  </Badge>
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
                  <Button
                    type="button"
                    size="sm"
                    variant={student.accountStatus === 'ACTIVE' ? 'destructive' : 'outline'}
                    disabled={
                      pendingAccountAction !== null ||
                      (student.accountStatus !== 'ACTIVE' &&
                        student.accountStatus !== 'INACTIVE')
                    }
                    isLoading={pendingAccountAction === 'status'}
                    onClick={() => void handleAccountStatusChange()}
                  >
                    {student.accountStatus === 'ACTIVE'
                      ? 'Suspend account'
                      : student.accountStatus === 'INACTIVE'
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
            </CardHeader>
            <CardContent>
              <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                <ProfileField label="Gender" value={student.gender ? formatEnum(student.gender) : null} />
                <ProfileField label="Email" value={student.email} />
                <ProfileField label="Phone number" value={student.phoneNumber} />
                <ProfileField label="Department" value={formatEnum(student.department)} />
                <ProfileField label="Program" value={formatEnum(student.program)} />
                <ProfileField label="Academic year / batch" value={student.academicYear} />
                <ProfileField label="Cumulative GPA" value={student.cgpa} />
                <div className="space-y-1">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Mentor assignment
                  </dt>
                  <dd>
                    <AssignmentStatusBadge student={student} />
                  </dd>
                </div>
                <ProfileField
                  label="Assigned mentor"
                  value={student.assignedMentor?.name ?? 'Not assigned'}
                />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="text-base">Mentor assignment</CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setAssignmentNotice(null);
                    setIsAssignmentDialogOpen(true);
                  }}
                >
                  {student.assignedMentor ? 'Change mentor' : 'Assign mentor'}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {student.assignedMentor ? (
                <dl className="grid gap-5 sm:grid-cols-2">
                  <ProfileField label="Mentor name" value={student.assignedMentor.name} />
                  <ProfileField label="Mentor account ID" value={student.assignedMentor.id} />
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No academic mentor is currently assigned to this student.
                </p>
              )}
            </CardContent>
          </Card>

          <StudentGradeCard studentId={studentId} />

          {isAssignmentDialogOpen && (
            <AssignMentorDialog
              student={student}
              mode={student.assignedMentor ? 'reassign' : 'assign'}
              onClose={() => setIsAssignmentDialogOpen(false)}
              onAssigned={handleAssignmentComplete}
            />
          )}

          <Link
            className={buttonVariants({ variant: 'outline' })}
            href="/department-head/students"
          >
            Back to student list
          </Link>
        </>
      )}
    </div>
  );
}
