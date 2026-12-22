import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SupervisorMessagesView } from '@/features/supervisor/components/SupervisorMessagesView';

export const instant = false;

export default function SupervisorMessagesPage() {
  return (
    <Suspense fallback={<PageLoader message="Loading advisor messages..." />}>
      <SupervisorMessagesView />
    </Suspense>
  );
}
