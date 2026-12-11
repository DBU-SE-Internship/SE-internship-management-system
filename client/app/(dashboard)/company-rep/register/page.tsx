import type { Metadata } from 'next';
import { RegisterSupervisorWorkspace } from '@/features/companies/components/RegisterSupervisorWorkspace';

export const metadata: Metadata = {
  title: 'Register Supervisor | SEIMS',
};

export default function CompanyRepRegisterSupervisorPage() {
  return <RegisterSupervisorWorkspace />;
}
