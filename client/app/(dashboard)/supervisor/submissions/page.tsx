import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SupervisorSubmissionsClient } from '@/features/supervisor/components/SubmissionsListView';

export const instant = false;

export default function SupervisorSubmissionsPage() {
  return (
    <Suspense fallback={<PageLoader message="Loading task submissions..." />}>
      <SupervisorSubmissionsClient />
    </Suspense>
  );
}
