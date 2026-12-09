import type { Metadata } from 'next';
import { CompanySettingsWorkspace } from '@/features/companies/components/CompanySettingsWorkspace';

export const metadata: Metadata = {
  title: 'Settings | SEIMS',
};

export default function CompanyRepSettingsPage() {
  return <CompanySettingsWorkspace />;
}
