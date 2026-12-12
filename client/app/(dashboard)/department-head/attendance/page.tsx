import type { Metadata } from 'next';
import { AttendanceManagementPage } from '@/features/department-head/components/AttendanceManagementPage';

export const metadata: Metadata = {
  title: 'Student Attendance | SEIMS',
};

export default function DepartmentHeadAttendancePage() {
  return <AttendanceManagementPage />;
}
