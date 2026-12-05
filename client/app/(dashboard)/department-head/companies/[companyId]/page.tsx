import { CompanyDetailsPage } from '@/features/department-head/components/CompanyDetailsPage';

export const instant = false;

export default async function DepartmentHeadCompanyDetailsPage({
  params,
}: {
  params: Promise<{ companyId: string }>;
}) {
  const { companyId } = await params;
  return <CompanyDetailsPage companyId={companyId} />;
}
