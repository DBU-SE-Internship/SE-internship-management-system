import type { Metadata } from 'next';
import { StudentAttendanceSummaryPage } from '@/features/department-head/components/StudentAttendanceSummaryPage';

export const metadata: Metadata = {
  title: 'Student Attendance Summary | SEIMS',
};

interface DepartmentHeadStudentAttendancePageProps {
  params: Promise<{ studentId: string }>;
}

export default async function DepartmentHeadStudentAttendancePage({
  params,
}: DepartmentHeadStudentAttendancePageProps) {
  const { studentId } = await params;
  return <StudentAttendanceSummaryPage studentId={studentId} />;
}
