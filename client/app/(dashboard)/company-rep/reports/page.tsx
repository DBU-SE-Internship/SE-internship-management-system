import type { Metadata } from 'next';
import { CompanyReportsWorkspace } from '@/features/companies/components/CompanyReportsWorkspace';

export const metadata: Metadata = {
  title: 'Internship Reports | SEIMS',
};

export default function CompanyRepReportsPage() {
  return <CompanyReportsWorkspace />;
}
