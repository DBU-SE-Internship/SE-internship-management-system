import type { Metadata } from 'next';
import { DefenseSchedulePage } from '@/features/defense-committee/components/DefenseSchedulePage';

export const metadata: Metadata = {
  title: 'Defense Evaluations | SEIMS',
};

export default function DefenseCommitteeEvaluationsPage() {
  return <DefenseSchedulePage />;
}
