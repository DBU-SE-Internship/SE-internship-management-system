import type { Metadata } from 'next';
import { SupervisorsManagementWorkspace } from '@/features/companies/components/SupervisorsManagementWorkspace';

export const metadata: Metadata = {
  title: 'Industry Supervisors | SEIMS',
};

export default function CompanyRepSupervisorsPage() {
  return <SupervisorsManagementWorkspace />;
}
