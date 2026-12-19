import type { Metadata } from 'next';
import { StudentRecommendationWorkspace } from '@/features/companies/components/StudentRecommendationWorkspace';

export const metadata: Metadata = {
  title: 'Recommendation Letter | SEIMS',
};

export default async function CompanyRepStudentRecommendationPage({
  params,
}: {
  params: Promise<{ placementId: string }>;
}) {
  const { placementId } = await params;
  return <StudentRecommendationWorkspace placementId={placementId} />;
}
