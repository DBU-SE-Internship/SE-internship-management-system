import type { Metadata } from 'next';
import { AdminSessionsWorkspace } from '@/features/system-admin/components/AdminSessionsWorkspace';

export const metadata: Metadata = {
  title: 'Active Sessions | SEIMS',
};

export default function AdminSessionsPage() {
  return <AdminSessionsWorkspace />;
}
