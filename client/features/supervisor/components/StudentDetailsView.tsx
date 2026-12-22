'use client';

import Link from 'next/link';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDate, formatEnum } from '@/lib/utils';
import { useStudentDetails } from '../hooks/useStudentDetails';
import type {
  AttendanceStatus,
  PlacementStatus,
  StudentDetails,
  SupervisorTaskStatus,
} from '../types/supervisor.types';

interface StudentDetailsViewProps {
  details: StudentDetails;
}

const PLACEMENT_BADGE: Record<PlacementStatus, BadgeVariant> = {
  ASSIGNED: 'primary',
  ACTIVE: 'success',
  COMPLETED: 'outline',
  TERMINATED: 'destructive',
};

const TASK_BADGE: Record<SupervisorTaskStatus, BadgeVariant> = {
  ASSIGNED: 'primary',
  SUBMITTED: 'warning',
  REVIEWED: 'success',
  RETURNED: 'secondary',
  CANCELLED: 'outline',
};

const ATTENDANCE_BADGE: Record<AttendanceStatus, BadgeVariant> = {
  PRESENT: 'success',
  ABSENT: 'destructive',
  LATE: 'warning',
  EXCUSED: 'outline',
};

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border py-2 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

export function StudentDetailsView({ details }: StudentDetailsViewProps) {
  const {
    student,
    placement,
    academicAdvisor,
    tasksSummary,
    attendanceSummary,
    evaluationSummary,
    finalReportSummary,
  } = details;

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {student.name}
            </h1>
            <Badge variant={PLACEMENT_BADGE[placement.status]}>
              {formatEnum(placement.status)}
            </Badge>
            {attendanceSummary.absenceThresholdReached && (
              <Badge
                variant={
                  attendanceSummary.absentDays > attendanceSummary.threshold
                    ? 'destructive'
                    : 'warning'
                }
              >
                {attendanceSummary.absentDays > attendanceSummary.threshold
                  ? `${attendanceSummary.absentDays} Absent (> 5 Dept. Head Fail Flag)`
                  : `5 / ${attendanceSummary.threshold} Absent (Final Warning)`}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {student.identifier} &bull; {student.university}
          </p>
        </div>

        <Link
          href="/supervisor/students"
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          Back to Students
        </Link>
      </div>

      {/* FR-5.4 / FR-2.5 Absence Alert */}
      {attendanceSummary.absenceThresholdReached && (
        <Alert
          variant={
            attendanceSummary.absentDays > attendanceSummary.threshold
              ? 'error'
              : 'warning'
          }
          title={
            attendanceSummary.absentDays > attendanceSummary.threshold
              ? 'Absence Limit Exceeded (> 5 Days — Department Head Review)'
              : '5-Day Absence Final Warning'
          }
        >
          {attendanceSummary.absentDays > attendanceSummary.threshold
            ? `This student has accumulated ${attendanceSummary.absentDays} strict ABSENT days (exceeded the 5-day limit). Flagged for Department Head fail decision (not Mentor).`
            : 'This student has accumulated 5 strict ABSENT days. This is a final warning only: must not be absent above 5 days (> 5 triggers failure by the Department Head).'}
        </Alert>
      )}

      {/* FR-2.3 & FR-2.4: Student/Placement Profile + Academic Advisor Contact */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Student Information</CardTitle>
            <CardDescription>
              Permitted student profile, academic details, and internship period.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DetailRow label="Student ID" value={student.identifier} />
            <DetailRow
              label="Sex"
              value={student.sex ? formatEnum(student.sex) : 'Not provided'}
            />
            <DetailRow label="University" value={student.university} />
            <DetailRow label="Department" value={student.department} />
            <DetailRow label="Email" value={student.email} />
            <DetailRow
              label="Phone"
              value={student.phoneNumber ?? 'Not provided'}
            />
            <DetailRow
              label="Academic Year / Batch"
              value={`${student.academicYear} (${student.batch})`}
            />
            <DetailRow
              label="Internship Period"
              value={`${formatDate(placement.startDate)} – ${formatDate(placement.endDate)}`}
            />
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader>
            <CardTitle>Academic Advisor Contact</CardTitle>
            <CardDescription>
              Faculty mentor assigned to coordinate academic supervision.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {academicAdvisor ? (
              <div>
                <DetailRow label="Advisor Name" value={academicAdvisor.name} />
                <DetailRow label="Staff ID" value={academicAdvisor.identifier} />
                <DetailRow label="Email" value={academicAdvisor.email} />
                <DetailRow
                  label="Phone"
                  value={academicAdvisor.phoneNumber ?? 'Not provided'}
                />
              </div>
            ) : (
              <EmptyState
                title="Pending Advisor Assignment"
                description="An Academic Advisor has not been assigned to this student yet."
              />
            )}
          </CardContent>
          <CardFooter className="justify-end gap-2 border-t border-border pt-4">
            <Link
              href="/supervisor/visits"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Supervision Visits
            </Link>
            <Link
              href={
                academicAdvisor
                  ? `/supervisor/messages?mentorId=${encodeURIComponent(academicAdvisor.id)}`
                  : '/supervisor/messages'
              }
              className={buttonVariants({ variant: 'primary', size: 'sm' })}
            >
              Message Advisor
            </Link>
          </CardFooter>
        </Card>
      </div>

      {/* FR-2.5: Tasks & Attendance Snapshots */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Assigned Tasks</CardTitle>
                <CardDescription>
                  {tasksSummary.totalActiveTasks} active &bull;{' '}
                  {tasksSummary.submittedCount} awaiting review &bull;{' '}
                  {tasksSummary.reviewedCount} reviewed
                </CardDescription>
              </div>
              <Badge variant="primary">
                {tasksSummary.totalActiveTasks} Active
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {tasksSummary.recentTasks.length === 0 ? (
              <EmptyState
                title="No tasks assigned yet"
                description="Tasks created for this student will appear here."
              />
            ) : (
              <ul className="divide-y divide-border">
                {tasksSummary.recentTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/supervisor/tasks/${encodeURIComponent(task.id)}`}
                        className="block truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {task.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {task.dueDate
                          ? `Due ${formatDate(task.dueDate)}`
                          : 'No deadline'}
                      </p>
                    </div>
                    <Badge variant={TASK_BADGE[task.status]}>
                      {formatEnum(task.status)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
          <CardFooter className="justify-end gap-2 border-t border-border pt-4">
            <Link
              href={`/supervisor/tasks?studentId=${encodeURIComponent(student.id)}`}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Manage Tasks
            </Link>
            <Link
              href={`/supervisor/tasks/create?studentId=${encodeURIComponent(student.id)}`}
              className={buttonVariants({ variant: 'primary', size: 'sm' })}
            >
              + Assign Task
            </Link>
          </CardFooter>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Attendance History</CardTitle>
                <CardDescription>
                  Present: {attendanceSummary.presentDays} &bull; Absent:{' '}
                  {attendanceSummary.absentDays} &bull; Late:{' '}
                  {attendanceSummary.lateDays} &bull; Excused:{' '}
                  {attendanceSummary.excusedDays}
                </CardDescription>
              </div>
              <Badge
                variant={
                  attendanceSummary.absenceThresholdReached
                    ? 'destructive'
                    : 'success'
                }
              >
                {attendanceSummary.absentDays} / {attendanceSummary.threshold} Absent
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {attendanceSummary.recentRecords.length === 0 ? (
              <EmptyState
                title="No attendance recorded yet"
                description="Daily attendance logs for this student will appear here."
              />
            ) : (
              <ul className="divide-y divide-border">
                {attendanceSummary.recentRecords.map((record) => (
                  <li
                    key={record.id}
                    className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {formatDate(record.date)}
                      </p>
                      {record.remark && (
                        <p className="truncate text-xs text-muted-foreground">
                          {record.remark}
                        </p>
                      )}
                    </div>
                    <Badge variant={ATTENDANCE_BADGE[record.status]}>
                      {formatEnum(record.status)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
          <CardFooter className="justify-end border-t border-border pt-4">
            <Link
              href="/supervisor/attendance"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Open Attendance
            </Link>
          </CardFooter>
        </Card>
      </div>

      {/* FR-2.5: Evaluation & Final Report Status */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Supervisor Evaluation Progress</CardTitle>
              <Badge
                variant={
                  evaluationSummary.status === 'SUBMITTED'
                    ? 'success'
                    : 'secondary'
                }
              >
                {formatEnum(evaluationSummary.status)}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {evaluationSummary.percentage !== null
                ? `Current calculated percentage: ${evaluationSummary.percentage}%`
                : 'No evaluated tasks recorded yet.'}
            </p>
            {evaluationSummary.submittedAt && (
              <p className="mt-1 text-xs text-muted-foreground">
                Submitted on {formatDate(evaluationSummary.submittedAt)}
              </p>
            )}
          </CardContent>
          <CardFooter className="justify-end border-t border-border pt-4">
            <Link
              href={`/supervisor/evaluations/${encodeURIComponent(student.id)}`}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              View Evaluation
            </Link>
          </CardFooter>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Final Internship Report</CardTitle>
              <Badge
                variant={
                  finalReportSummary.status === 'SUBMITTED'
                    ? 'success'
                    : finalReportSummary.status === 'DRAFT'
                      ? 'warning'
                      : 'outline'
                }
              >
                {formatEnum(finalReportSummary.status)}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Submitted to the Department Head after the student finishes their
              internship.
            </p>
            {finalReportSummary.submittedAt && (
              <p className="mt-1 text-xs text-muted-foreground">
                Submitted on {formatDate(finalReportSummary.submittedAt)}
              </p>
            )}
          </CardContent>
          <CardFooter className="justify-end border-t border-border pt-4">
            <Link
              href={`/supervisor/reports/${encodeURIComponent(student.id)}`}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Final Report
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

export function SupervisorStudentDetailsClient({
  studentId,
}: {
  studentId: string;
}) {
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
