import type { Metadata } from 'next';
import { StudentManagementPage } from '@/features/department-head/components/StudentManagementPage';

export const metadata: Metadata = {
  title: 'Student Management | SEIMS',
};

export default function DepartmentHeadStudentsPage() {
  return <StudentManagementPage />;
}
