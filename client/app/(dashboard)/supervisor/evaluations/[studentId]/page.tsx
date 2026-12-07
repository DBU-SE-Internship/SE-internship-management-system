import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SupervisorEvaluationDetailClient } from '@/features/supervisor/components/EvaluationDetailView';

export const instant = false;

async function EvaluationDetailLoader({
  params,
}: Readonly<{
  params: Promise<{ studentId: string }>;
}>) {
  const { studentId } = await params;
  return <SupervisorEvaluationDetailClient studentId={studentId} />;
}

export default function SupervisorStudentEvaluationPage({
  params,
}: Readonly<{
  params: Promise<{ studentId: string }>;
}>) {
  return (
    <Suspense fallback={<PageLoader message="Loading evaluation breakdown..." />}>
      <EvaluationDetailLoader params={params} />
    </Suspense>
  );
}
