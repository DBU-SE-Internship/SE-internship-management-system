import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SupervisorAssignedStudentsClient } from '@/features/supervisor/components/AssignedStudentsTable';

export const instant = false;

export default function SupervisorAssignedStudentsPage() {
  return (
    <Suspense fallback={<PageLoader message="Loading assigned students..." />}>
      <SupervisorAssignedStudentsClient />
    </Suspense>
  );
}
