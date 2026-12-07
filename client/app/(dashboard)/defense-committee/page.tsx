import type { Metadata } from 'next';
import { DefenseOverviewPage } from '@/features/defense-committee/components/DefenseOverviewPage';

export const metadata: Metadata = {
  title: 'Defense Committee | SEIMS',
};

export default function DefenseCommitteeDashboardPage() {
  return <DefenseOverviewPage />;
}
