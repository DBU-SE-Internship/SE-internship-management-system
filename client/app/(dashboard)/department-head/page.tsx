import { MentorManagementOverview } from '@/features/department-head/components/MentorManagementOverview';
import { AppealsOverviewCard } from '@/features/department-head/components/AppealsOverviewCard';

export default function DepartmentHeadDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Department Head Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Oversee stakeholder provisioning, industry partnerships, placements,
          and defense scheduling.
        </p>
      </div>

      <MentorManagementOverview />
      <AppealsOverviewCard />
    </div>
  );
}
