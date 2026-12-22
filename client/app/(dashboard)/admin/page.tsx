import type { Metadata } from 'next';
import { AdminOverviewWorkspace } from '@/features/system-admin/components/AdminOverviewWorkspace';

export const metadata: Metadata = {
  title: 'System Overview | SEIMS',
};

export default function AdminOverviewPage() {
  return <AdminOverviewWorkspace />;
}
