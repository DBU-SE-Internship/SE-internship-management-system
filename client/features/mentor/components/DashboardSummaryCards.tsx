'use client';

import Link from 'next/link';
import type { MentorDashboardSummary } from '../types/mentor.types';

interface DashboardSummaryCardsProps {
  summary: MentorDashboardSummary;
}

export function DashboardSummaryCards({ summary }: DashboardSummaryCardsProps) {
  const {
    assignedStudentsCount,
    activePlacementsCount,
    pendingWeeklyReportsCount,
  } = summary;

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {/* FR-1.1 & FR-1.2 (#70): Assigned Students — DBU Blue Tall Editorial Card */}
      <div className="flex min-h-[420px] flex-col items-center justify-center bg-primary px-10 py-14 text-center text-primary-foreground shadow-sm">
        <span className="mb-3 font-mono text-5xl font-bold tabular-nums tracking-tight">
          {assignedStudentsCount}
        </span>
        <h2 className="text-2xl font-extrabold uppercase tracking-wider">
          Assigned Students
        </h2>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-primary-foreground/90">
          {assignedStudentsCount > 0
            ? `${activePlacementsCount} active internship placements currently under your academic supervision.`
            : 'No students are currently assigned under your academic supervision.'}
        </p>
        <Link
          href="/mentor/students"
          className="mt-8 inline-block border-b-2 border-secondary pb-1 text-xs font-bold uppercase tracking-widest text-secondary transition-opacity hover:opacity-85"
        >
          View Assigned Students
        </Link>
      </div>

      {/* FR-1.3: Pending Weekly Reports — DBU Gold Tall Editorial Card */}
      <div className="flex min-h-[420px] flex-col items-center justify-center bg-secondary px-10 py-14 text-center text-secondary-foreground shadow-sm">
        <span className="mb-3 font-mono text-5xl font-bold tabular-nums tracking-tight">
          {pendingWeeklyReportsCount}
        </span>
        <h2 className="text-2xl font-extrabold uppercase tracking-wider">
          Pending Reports
        </h2>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-secondary-foreground/85">
          {pendingWeeklyReportsCount > 0
            ? 'Submitted weekly internship reports awaiting your review and feedback.'
            : 'All submitted weekly internship reports have been reviewed.'}
        </p>
        <Link
          href="/mentor/reports"
          className="mt-8 inline-block border-b-2 border-secondary-foreground pb-1 text-xs font-bold uppercase tracking-widest text-secondary-foreground transition-opacity hover:opacity-80"
        >
          Review Weekly Reports
        </Link>
      </div>
    </div>
  );
}
