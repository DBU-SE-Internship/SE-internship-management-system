import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SupervisorTaskDetailClient } from '@/features/supervisor/components/TaskDetailReviewView';

export const instant = false;

async function SubmissionDetailLoader({
  params,
}: {
  params: Promise<{ taskId: string }>;
}) {
  const { taskId } = await params;
  return (
    <SupervisorTaskDetailClient
      taskId={taskId}
      mode="submission"
      backHref="/supervisor/submissions"
      backLabel="Back to Submissions"
    />
  );
}

export default function SupervisorSubmissionDetailPage({
  params,
}: {
  params: Promise<{ taskId: string }>;
}) {
  return (
    <Suspense fallback={<PageLoader message="Loading submission details..." />}>
      <SubmissionDetailLoader params={params} />
    </Suspense>
  );
}
