import Link from 'next/link';
import { MentorManagementOverview } from '@/features/department-head/components/MentorManagementOverview';
import { AppealsOverviewCard } from '@/features/department-head/components/AppealsOverviewCard';
import { DepartmentHeadNotificationsOverviewCard } from '@/features/department-head/components/DepartmentHeadNotificationsOverviewCard';
import { buttonVariants } from '@/components/ui/button';

export default function DepartmentHeadDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Department Head Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Oversee stakeholder provisioning, industry partnerships, placements,
            and defense scheduling.
          </p>
        </div>
        <Link
          href="/department-head/notifications"
          className={buttonVariants({ variant: 'primary' })}
        >
          View notifications
        </Link>
      </div>

      <DepartmentHeadNotificationsOverviewCard />
      <MentorManagementOverview />
      <AppealsOverviewCard />
    </div>
  );
}
