import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SupervisorAttendanceClient } from '@/features/supervisor/components/AttendanceManagementView';

export const instant = false;

export default function SupervisorAttendancePage() {
  return (
    <Suspense fallback={<PageLoader message="Loading attendance workspace..." />}>
      <SupervisorAttendanceClient />
    </Suspense>
  );
}
