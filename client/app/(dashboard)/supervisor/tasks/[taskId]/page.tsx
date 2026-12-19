import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SupervisorTaskDetailClient } from '@/features/supervisor/components/TaskDetailReviewView';

export const instant = false;

async function TaskDetailLoader({
  params,
}: {
  params: Promise<{ taskId: string }>;
}) {
  const { taskId } = await params;
  return <SupervisorTaskDetailClient taskId={taskId} />;
}

export default function SupervisorTaskDetailPage({
  params,
}: {
  params: Promise<{ taskId: string }>;
}) {
  return (
    <Suspense fallback={<PageLoader message="Loading task details..." />}>
      <TaskDetailLoader params={params} />
    </Suspense>
  );
}
