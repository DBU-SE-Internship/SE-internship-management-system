import type { Metadata } from 'next';
import { AuditLogsWorkspace } from '@/features/system-admin/components/AuditLogsWorkspace';

export const metadata: Metadata = {
  title: 'Audit & Security Logs | SEIMS',
};

export default function AdminAuditLogsPage() {
  return <AuditLogsWorkspace />;
}
