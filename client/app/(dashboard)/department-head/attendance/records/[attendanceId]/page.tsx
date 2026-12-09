import type { Metadata } from 'next';
import { AttendanceRecordDetailsPage } from '@/features/department-head/components/AttendanceRecordDetailsPage';

export const metadata: Metadata = {
  title: 'Attendance Record | SEIMS',
};

interface DepartmentHeadAttendanceRecordPageProps {
  params: Promise<{ attendanceId: string }>;
}

export default async function DepartmentHeadAttendanceRecordPage({
  params,
}: DepartmentHeadAttendanceRecordPageProps) {
  const { attendanceId } = await params;
  return <AttendanceRecordDetailsPage attendanceId={attendanceId} />;
}
