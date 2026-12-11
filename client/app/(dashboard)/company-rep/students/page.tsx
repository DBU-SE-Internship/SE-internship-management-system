import type { Metadata } from 'next';
import { AssignedStudentsWorkspace } from '@/features/companies/components/AssignedStudentsWorkspace';

export const metadata: Metadata = {
  title: 'Assigned Students | SEIMS',
};

export default function CompanyRepAssignedStudentsPage() {
  return <AssignedStudentsWorkspace />;
}
