import type { Metadata } from 'next';
import { CapacityManagementWorkspace } from '@/features/companies/components/CapacityManagementWorkspace';

export const metadata: Metadata = {
  title: 'Capacity & Selection Criteria | SEIMS',
};

export default function CompanyRepCapacitiesPage() {
  return <CapacityManagementWorkspace />;
}
