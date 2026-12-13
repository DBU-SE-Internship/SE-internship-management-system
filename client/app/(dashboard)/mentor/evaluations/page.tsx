import type { Metadata } from 'next';
import { MentorEvaluationsSummaryView } from '@/features/mentor/components/MentorEvaluationsSummaryView';

export const metadata: Metadata = {
  title: 'Mentor Evaluations | SEIMS',
};

export default function MentorEvaluationsRoutePage() {
  return <MentorEvaluationsSummaryView />;
}
