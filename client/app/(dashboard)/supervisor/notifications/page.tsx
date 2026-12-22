import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SupervisorNotificationsView } from '@/features/supervisor/components/SupervisorNotificationsView';

export const instant = false;

export default function SupervisorNotificationsPage() {
  return (
    <Suspense fallback={<PageLoader message="Loading notifications..." />}>
      <SupervisorNotificationsView />
    </Suspense>
  );
}
