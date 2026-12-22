import type { Metadata } from 'next';
import { AdminUsersWorkspace } from '@/features/system-admin/components/AdminUsersWorkspace';

export const metadata: Metadata = {
  title: 'Users & Access | SEIMS',
};

export default function AdminUsersPage() {
  return <AdminUsersWorkspace />;
}
