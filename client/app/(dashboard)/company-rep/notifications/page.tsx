import type { Metadata } from 'next';
import { CompanyNotificationsWorkspace } from '@/features/companies/components/CompanyNotificationsWorkspace';

export const metadata: Metadata = {
  title: 'Notifications | SEIMS',
};

export default function CompanyRepNotificationsPage() {
  return <CompanyNotificationsWorkspace />;
}
