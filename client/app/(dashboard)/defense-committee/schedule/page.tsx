import type { Metadata } from 'next';
import { DefenseSchedulePage } from '@/features/defense-committee/components/DefenseSchedulePage';

export const metadata: Metadata = {
  title: 'Defense Schedule | SEIMS',
};

export default function DefenseCommitteeSchedulePage() {
  return <DefenseSchedulePage />;
}
