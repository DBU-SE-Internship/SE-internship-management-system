import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { SupervisorStudentDetailsClient } from '@/features/supervisor/components/StudentDetailsView';

export const instant = false;

async function StudentDetailsLoader({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = await params;
  return <SupervisorStudentDetailsClient studentId={studentId} />;
}

export default function SupervisorStudentDetailsPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  return (
    <Suspense fallback={<PageLoader message="Loading student details..." />}>
      <StudentDetailsLoader params={params} />
    </Suspense>
  );
}
