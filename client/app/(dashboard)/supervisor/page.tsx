import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SupervisorDashboardView } from '@/features/supervisor/components/SupervisorDashboardView';

export const instant = false;

export default function SupervisorDashboardPage() {
  return (
    <Suspense fallback={<PageLoader message="Loading supervisor dashboard..." />}>
      <SupervisorDashboardView />
    </Suspense>
  );
}
