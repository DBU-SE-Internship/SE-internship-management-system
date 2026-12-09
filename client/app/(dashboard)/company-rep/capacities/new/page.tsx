import type { Metadata } from 'next';
import { CreateCompanyOpportunityWorkspace } from '@/features/companies/components/CreateCompanyOpportunityWorkspace';

export const metadata: Metadata = {
  title: 'Create Internship Opportunity | SEIMS',
};

export default function CompanyRepCreateOpportunityPage() {
  return <CreateCompanyOpportunityWorkspace />;
}
