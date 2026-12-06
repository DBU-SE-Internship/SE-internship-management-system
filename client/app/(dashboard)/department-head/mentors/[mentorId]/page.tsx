import type { Metadata } from 'next';
import { MentorDetailsPage } from '@/features/department-head/components/MentorDetailsPage';

export const metadata: Metadata = {
  title: 'Mentor Details | SEIMS',
};

interface DepartmentHeadMentorDetailsPageProps {
  params: Promise<{ mentorId: string }>;
}

export default async function DepartmentHeadMentorDetailsPage({
  params,
}: DepartmentHeadMentorDetailsPageProps) {
  const { mentorId } = await params;
  return <MentorDetailsPage mentorId={mentorId} />;
}
