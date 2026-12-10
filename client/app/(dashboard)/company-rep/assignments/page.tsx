import type { Metadata } from 'next';
import { AssignmentsManagementWorkspace } from '@/features/companies/components/AssignmentsManagementWorkspace';

export const metadata: Metadata = {
  title: 'Student–Supervisor Assignments | SEIMS',
};

export default function CompanyRepAssignmentsPage() {
  return <AssignmentsManagementWorkspace />;
}
