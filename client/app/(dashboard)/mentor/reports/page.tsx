import { Suspense } from 'react';
import { MentorReportsView } from '@/features/mentor/components/MentorReportsView';

export const instant = false;

export default function MentorReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">Loading reports...</div>
      }
    >
      <MentorReportsView />
    </Suspense>
  );
}
