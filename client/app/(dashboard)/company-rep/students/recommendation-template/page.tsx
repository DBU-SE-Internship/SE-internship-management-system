import type { Metadata } from 'next';
import { RecommendationTemplateWorkspace } from '@/features/companies/components/RecommendationTemplateWorkspace';

export const metadata: Metadata = {
  title: 'Recommendation Letter Template | SEIMS',
};

export default function CompanyRepRecommendationTemplatePage() {
  return <RecommendationTemplateWorkspace />;
}
