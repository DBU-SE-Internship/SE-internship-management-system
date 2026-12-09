import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { FinalReportsOverviewView } from '@/features/supervisor/components/FinalReportsOverviewView';

export const instant = false;

export default function SupervisorFinalReportsPage() {
  return (
    <Suspense
      fallback={<PageLoader message="Loading final internship reports..." />}
    >
      <FinalReportsOverviewView />
    </Suspense>
  );
}
