import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { CreateSupervisorTaskClient } from '@/features/supervisor/components/TaskForm';

export const instant = false;

export default function CreateSupervisorTaskPage() {
  return (
    <Suspense fallback={<PageLoader message="Loading task form..." />}>
      <CreateSupervisorTaskClient />
    </Suspense>
  );
}
