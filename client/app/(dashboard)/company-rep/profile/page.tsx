import type { Metadata } from 'next';
import { CompanyProfileWorkspace } from '@/features/companies/components/CompanyProfileWorkspace';

export const metadata: Metadata = {
  title: 'Company Profile | SEIMS',
};

export default function CompanyProfilePage() {
  return <CompanyProfileWorkspace />;
}
