import type { Metadata } from 'next';
import { CapacityCriteriaDetailWorkspace } from '@/features/companies/components/CapacityCriteriaDetailWorkspace';

export const metadata: Metadata = {
  title: 'Selection Criteria | SEIMS',
};

export default async function CompanyRepCapacityCriteriaPage({
  params,
}: {
  params: Promise<{ capacityId: string }>;
}) {
  const { capacityId } = await params;
  return <CapacityCriteriaDetailWorkspace capacityId={capacityId} />;
}
