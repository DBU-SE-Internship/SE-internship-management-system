import type { Metadata } from 'next';
import { Suspense } from 'react';
import { StakeholderRegistrationForm } from '@/features/department-head/components/StakeholderRegistrationForm';
import { DepartmentHeadBackLink } from '@/features/department-head/components/DepartmentHeadBackLink';
import { Spinner } from '@/components/feedback/spinner';

export const metadata: Metadata = {
  title: 'Register Stakeholder | SEIMS',
};

export default function RegisterStakeholderPage() {
  return (
    <div className="w-full px-4 py-8 sm:px-6">

      {/* ── Page header ── */}
      <div className="mb-6">
        <DepartmentHeadBackLink href="/department-head" label="dashboard" />
        <h1 className="text-2xl font-bold text-foreground">Register Stakeholder</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Provision new accounts for students, academic mentors, or partner companies.
          Registered users will receive login instructions and must set their password on first sign-in.
        </p>
      </div>

      {/* ── Registration card — same card style as landing page ── */}
      <div className="rounded-xl border border-border bg-card shadow-sm">
        {/* Blue top accent bar — matches the university portal card in screenshot */}
        <div className="rounded-t-xl border-b-4 border-primary px-6 py-5">
          <p className="font-semibold text-foreground">Stakeholder Registration</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Select a stakeholder type, complete the form, and submit to provision the account.
          </p>
        </div>

        <div className="px-6 py-6">
          <Suspense fallback={<div className="flex justify-center py-10"><Spinner /></div>}>
            <StakeholderRegistrationForm />
          </Suspense>
        </div>
      </div>

    </div>
  );
}
