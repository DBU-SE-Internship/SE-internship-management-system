import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SupervisorEvaluationsOverviewClient } from '@/features/supervisor/components/EvaluationsOverviewView';

export const instant = false;

export default function SupervisorEvaluationsPage() {
  return (
    <Suspense fallback={<PageLoader message="Loading evaluations..." />}>
      <SupervisorEvaluationsOverviewClient />
    </Suspense>
  );
}
