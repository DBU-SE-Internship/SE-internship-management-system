import { Suspense } from 'react';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { FinalReportDetailClient } from '@/features/supervisor/components/FinalReportDetailView';

export const instant = false;

async function FinalReportDetailLoader({
  params,
}: Readonly<{
  params: Promise<{ studentId: string }>;
}>) {
  const { studentId } = await params;
  return <FinalReportDetailClient studentId={studentId} />;
}

export default function SupervisorStudentFinalReportPage({
  params,
}: Readonly<{
  params: Promise<{ studentId: string }>;
}>) {
  return (
    <Suspense
      fallback={<PageLoader message="Loading final internship report..." />}
    >
      <FinalReportDetailLoader params={params} />
    </Suspense>
  );
}
