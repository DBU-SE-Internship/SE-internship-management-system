import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SupervisionVisitsView } from '@/features/supervisor/components/SupervisionVisitsView';

export const instant = false;

export default function SupervisorVisitsPage() {
  return (
    <Suspense
      fallback={<PageLoader message="Loading supervision visits..." />}
    >
      <SupervisionVisitsView />
    </Suspense>
  );
}
