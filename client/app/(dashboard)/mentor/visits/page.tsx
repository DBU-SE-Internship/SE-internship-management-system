import { Suspense } from 'react';
import { UpcomingVisitsView } from '@/features/mentor/components/UpcomingVisitsView';

export const instant = false;

export default function MentorVisitsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">
          Loading supervision visits...
        </div>
      }
    >
      <UpcomingVisitsView />
    </Suspense>
  );
}
