import type { Metadata } from 'next';
import { CycleRolloverWorkspace } from '@/features/system-admin/components/CycleRolloverWorkspace';

export const metadata: Metadata = {
  title: 'Academic Cycle Rollover | SEIMS',
};

export default function AdminCycleRolloverPage() {
  return <CycleRolloverWorkspace />;
}
