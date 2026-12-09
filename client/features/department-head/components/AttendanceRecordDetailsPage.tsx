'use client';

import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatEnum } from '@/lib/utils';
import type { AttendanceStatus } from '../types/attendance-management.types';
import { useDepartmentHeadAttendanceRecord } from '../hooks/useAttendanceManagement';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';

function statusVariant(status: AttendanceStatus) {
  if (status === 'PRESENT') return 'success';
  if (status === 'ABSENT') return 'destructive';
  if (status === 'LATE') return 'warning';
  return 'secondary';
}

function DetailField({
  label,
  value,
}: {
  label: string;
  value: string | null;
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

export function AttendanceRecordDetailsPage({
  attendanceId,
}: {
  attendanceId: string;
}) {
  const { record, isLoading, errorMessage, refresh } =
    useDepartmentHeadAttendanceRecord(attendanceId);

  return (
    <div className="space-y-6">
      <div>
        <DepartmentHeadBackLink
          href="/department-head/attendance"
          label="attendance"
        />
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Attendance Record
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review the supervisor-submitted attendance entry.
        </p>
      </div>

      {errorMessage ? (
        <Alert variant="error" title="Could not load attendance record">
          <p>{errorMessage}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
            Retry
          </Button>
        </Alert>
      ) : isLoading ? (
        <PageLoader message="Loading attendance record..." />
      ) : !record ? (
        <EmptyState
          title="Attendance record not found"
          description="The record may have been removed or the ID is incorrect."
        />
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle>{record.student.fullName}</CardTitle>
            <Badge variant={statusVariant(record.status)}>
              {formatEnum(record.status)}
            </Badge>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField label="Student ID" value={record.student.studentId} />
              <DetailField label="Attendance date" value={record.date} />
              <DetailField label="Company" value={record.company.name} />
              <DetailField label="Supervisor" value={record.supervisor.name} />
              <DetailField label="Academic year" value={record.placement.academicYear} />
              <DetailField label="Placement status" value={formatEnum(record.placement.status)} />
              <DetailField label="Remark" value={record.remark} />
              <DetailField label="Created" value={record.createdAt} />
              <DetailField label="Last updated" value={record.updatedAt} />
              <DetailField label="Record ID" value={record.id} />
              <DetailField label="Placement ID" value={record.placementId} />
            </dl>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
