import type { Metadata } from 'next';
import { MentorManagementPage } from '@/features/department-head/components/MentorManagementPage';

export const metadata: Metadata = {
  title: 'Academic Mentor Management | SEIMS',
};

export default function DepartmentHeadMentorsPage() {
  return <MentorManagementPage />;
}
