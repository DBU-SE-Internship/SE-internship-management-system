import { AppealsOverviewCard } from '@/features/department-head/components/AppealsOverviewCard';
import { DepartmentHeadNotificationsOverviewCard } from '@/features/department-head/components/DepartmentHeadNotificationsOverviewCard';
import { DepartmentHeadAnalyticsDashboard } from '@/features/department-head/components/DepartmentHeadAnalyticsDashboard';

export default function DepartmentHeadDashboardPage() {
  return (
    <div className="space-y-6">
      <DepartmentHeadAnalyticsDashboard />
      <DepartmentHeadNotificationsOverviewCard />
      <AppealsOverviewCard />
    </div>
  );
}
