import type { Metadata } from 'next';
import { StudentDetailsPage } from '@/features/department-head/components/StudentDetailsPage';

export const metadata: Metadata = {
  title: 'Student Profile | SEIMS',
};

interface DepartmentHeadStudentDetailsPageProps {
  params: Promise<{ studentId: string }>;
}

export default async function DepartmentHeadStudentDetailsPage({
  params,
}: DepartmentHeadStudentDetailsPageProps) {
  const { studentId } = await params;
  return <StudentDetailsPage studentId={studentId} />;
}
