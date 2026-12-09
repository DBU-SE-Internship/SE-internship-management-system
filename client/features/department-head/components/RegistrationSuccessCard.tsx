'use client';

import React, { useState } from 'react';
import type { RegistrationSuccessPayload, StakeholderType } from '../types/department-head.types';
import { Button } from '@/components/ui/button';

const STAKEHOLDER_LABELS: Record<StakeholderType, string> = {
  STUDENT: 'Student',
  MENTOR:  'Academic Mentor',
  COMPANY: 'Company',
};

interface RegistrationSuccessCardProps {
  payload: RegistrationSuccessPayload;
  onRegisterAnother: () => void;
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:gap-4 border-b border-border last:border-0">
      <span className="w-40 shrink-0 text-xs font-medium text-muted-foreground">{label}</span>
      <span className="text-sm text-foreground break-all">{value}</span>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 mb-1 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
      {children}
    </p>
  );
}

export function RegistrationSuccessCard({ payload, onRegisterAnother }: RegistrationSuccessCardProps) {
  const [copied, setCopied] = useState(false);
  const { stakeholderType, result } = payload;
  const isCompany    = stakeholderType === 'COMPANY';
  const companyResult = isCompany && 'company' in result ? result : null;
  const userResult    = !isCompany && 'email'   in result ? result : null;
  const tempPassword  = userResult?.temporaryPassword ?? companyResult?.representative.temporaryPassword;

  async function handleCopyPassword() {
    if (!tempPassword) return;
    await navigator.clipboard.writeText(tempPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col gap-5">

      {/* ── Success banner ── */}
      <div className="flex items-start gap-4 rounded-xl border border-green-200 bg-green-50 p-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700 text-lg font-bold">
          ✓
        </div>
        <div>
          <p className="font-semibold text-green-800">Registration successful</p>
          <p className="mt-0.5 text-sm text-green-700">
            The {STAKEHOLDER_LABELS[stakeholderType].toLowerCase()} account has been provisioned.
            They will receive login instructions and must set their password on first sign-in.
          </p>
        </div>
      </div>

      {/* ── Summary card ── */}
      <div className="rounded-xl border border-border bg-white">
        {/* Card header — blue top bar like landing page cards */}
        <div className="flex items-center justify-between rounded-t-xl border-b border-border px-5 py-4">
          <div>
            <p className="font-semibold text-foreground">Registration Summary</p>
            <p className="text-xs text-muted-foreground">
              {STAKEHOLDER_LABELS[stakeholderType]} details recorded below
            </p>
          </div>
          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
            Account Provisioned
          </span>
        </div>

        {/* Card body */}
        <div className="px-5 py-2">
          {userResult && (
            <>
              <InfoRow label="Full Name"       value={userResult.name} />
              <InfoRow label="Email"           value={userResult.email} />
              <InfoRow label="Role"            value={userResult.role} />
              <InfoRow label="Portal"          value={userResult.portalType} />
              <InfoRow label="Account Status"  value={userResult.status} />
              {tempPassword && (
                <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-border last:border-0">
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-4">
                    <span className="w-40 shrink-0 text-xs font-medium text-muted-foreground">
                      Default Password
                    </span>
                    <code className="rounded bg-muted px-2 py-0.5 font-mono text-sm font-semibold text-foreground">
                      {tempPassword}
                    </code>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={handleCopyPassword}>
                    {copied ? 'Copied!' : 'Copy'}
                  </Button>
                </div>
              )}
            </>
          )}

          {companyResult && (
            <>
              <SectionLabel>Company</SectionLabel>
              <InfoRow label="Company Name" value={companyResult.company.name} />
              <InfoRow label="Industry Sector" value={companyResult.company.industrySector} />
              {companyResult.company.tinNumber && (
                <InfoRow label="TIN / Registration No." value={companyResult.company.tinNumber} />
              )}
              {companyResult.company.city && (
                <InfoRow label="City" value={companyResult.company.city} />
              )}
              {companyResult.company.region && (
                <InfoRow label="Region" value={companyResult.company.region} />
              )}
              <InfoRow label="Specific Address" value={companyResult.company.address} />
              {companyResult.company.website && (
                <InfoRow label="Website" value={companyResult.company.website} />
              )}
              {companyResult.company.companyEmail && (
                <InfoRow label="Company Email" value={companyResult.company.companyEmail} />
              )}

              <SectionLabel>Representative</SectionLabel>
              <InfoRow label="Full Name"       value={companyResult.representative.name} />
              <InfoRow label="Email"           value={companyResult.representative.email} />
              <InfoRow label="Account Status"  value={companyResult.representative.status} />
              {companyResult.invitation && (
                <>
                  <InfoRow label="Invitation Status" value={`${companyResult.invitation.status} (${new Date(companyResult.invitation.invitedAt).toLocaleString()})`} />
                  <InfoRow label="Partner Login URL" value={companyResult.invitation.loginUrl} />
                </>
              )}
              {tempPassword && (
                <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-border last:border-0">
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-4">
                    <span className="w-40 shrink-0 text-xs font-medium text-muted-foreground">
                      Default Password
                    </span>
                    <code className="rounded bg-muted px-2 py-0.5 font-mono text-sm font-semibold text-foreground">
                      {tempPassword}
                    </code>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={handleCopyPassword}>
                    {copied ? 'Copied!' : 'Copy'}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── Actions ── */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          A temporary password has been generated. The user must change it on first login.
        </p>
        <Button variant="primary" onClick={onRegisterAnother}>
          + Register Another
        </Button>
      </div>
    </div>
  );
}
