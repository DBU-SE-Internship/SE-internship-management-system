import { StudentProgressDetailView } from '@/features/mentor/components/StudentProgressDetailView';

export const instant = false;

interface StudentProgressPageProps {
  params: Promise<{ studentId: string }>;
}

export default async function MentorStudentProgressPage({
  params,
}: StudentProgressPageProps) {
  const { studentId } = await params;
  return <StudentProgressDetailView studentId={studentId} />;
}
