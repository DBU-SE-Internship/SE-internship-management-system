import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SupervisorTasksClient } from '@/features/supervisor/components/TasksListTable';

export const instant = false;

export default function SupervisorTasksPage() {
  return (
    <Suspense fallback={<PageLoader message="Loading workplace tasks..." />}>
      <SupervisorTasksClient />
    </Suspense>
  );
}
