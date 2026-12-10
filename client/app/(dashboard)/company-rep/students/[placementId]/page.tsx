import type { Metadata } from 'next';
import { StudentPlacementDetailWorkspace } from '@/features/companies/components/StudentPlacementDetailWorkspace';

export const metadata: Metadata = {
  title: 'Placement Details | SEIMS',
};

export default async function CompanyRepPlacementDetailPage({
  params,
}: {
  params: Promise<{ placementId: string }>;
}) {
  const { placementId } = await params;
  return <StudentPlacementDetailWorkspace placementId={placementId} />;
}
