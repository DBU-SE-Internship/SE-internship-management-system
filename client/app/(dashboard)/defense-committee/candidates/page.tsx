import type { Metadata } from 'next';
import { DefenseSchedulePage } from '@/features/defense-committee/components/DefenseSchedulePage';

export const metadata: Metadata = {
  title: 'Defense Candidates | SEIMS',
};

export default function DefenseCommitteeCandidatesPage() {
  return <DefenseSchedulePage />;
}
