import type { Metadata } from 'next';
import { SupervisorDetailWorkspace } from '@/features/companies/components/SupervisorDetailWorkspace';

export const metadata: Metadata = {
  title: 'Supervisor Details | SEIMS',
};

export default async function CompanyRepSupervisorDetailPage({
  params,
}: {
  params: Promise<{ supervisorId: string }>;
}) {
  const { supervisorId } = await params;
  return <SupervisorDetailWorkspace supervisorId={supervisorId} />;
}
