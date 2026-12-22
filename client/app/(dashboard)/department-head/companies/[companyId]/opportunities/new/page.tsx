import { CreateInternshipOpportunityPage } from '@/features/department-head/components/CreateInternshipOpportunityPage';

export const instant = false;

export default async function CreateDepartmentHeadOpportunityPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  return <CreateInternshipOpportunityPage companyId={companyId} />;
}
