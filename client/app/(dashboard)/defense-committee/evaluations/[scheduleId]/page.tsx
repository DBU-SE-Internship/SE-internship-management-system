import type { Metadata } from 'next';
import { DefenseEvaluationDetailPage } from '@/features/defense-committee/components/DefenseEvaluationDetailPage';

export const metadata: Metadata = {
  title: 'Candidate Evaluation | SEIMS',
};

export default async function DefenseEvaluationRoutePage({
  params,
}: {
  params: Promise<{ scheduleId: string }>;
}) {
  const { scheduleId } = await params;
  return <DefenseEvaluationDetailPage scheduleId={scheduleId} />;
}
