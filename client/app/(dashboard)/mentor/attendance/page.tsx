import { Suspense } from 'react';
import { MentorAttendanceView } from '@/features/mentor/components/MentorAttendanceView';

export const instant = false;

export default function MentorAttendancePage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">
          Loading attendance...
        </div>
      }
    >
      <MentorAttendanceView />
    </Suspense>
  );
}
