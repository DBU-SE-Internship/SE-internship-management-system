import type { Metadata } from 'next';
import { MentorGradingPage } from '@/features/grading/components/MentorGradingPage';

export const metadata: Metadata = {
  title: 'Mentor Evaluations | SEIMS',
};

export default function MentorEvaluationsRoutePage() {
  return <MentorGradingPage />;
}
