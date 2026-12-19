import { InternshipOpportunityDetailsPage } from '@/features/department-head/components/InternshipOpportunityDetailsPage';

export const instant = false;

export default async function DepartmentHeadOpportunityDetailsPage({
  params,
}: {
  params: Promise<{ companyId: string; opportunityId: string }>;
}) {
  const { companyId, opportunityId } = await params;
  return (
    <InternshipOpportunityDetailsPage
      companyId={companyId}
      opportunityId={opportunityId}
    />
  );
}
