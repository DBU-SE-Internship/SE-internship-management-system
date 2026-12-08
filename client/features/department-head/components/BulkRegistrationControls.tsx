'use client';

import React, { useState } from 'react';
import type { RegistrationSuccessPayload } from '../types/department-head.types';
import { Button } from '@/components/ui/button';

interface InlineRegistrationBannerProps {
  payload: RegistrationSuccessPayload;
  onDismiss: () => void;
}

export function InlineRegistrationBanner({
  payload,
  onDismiss,
}: InlineRegistrationBannerProps) {
  const [copied, setCopied] = useState(false);

  const isCompany = payload.stakeholderType === 'COMPANY';
  const companyResult =
    isCompany && 'company' in payload.result ? payload.result : null;
  const userResult =
    !isCompany && 'email' in payload.result ? payload.result : null;

  const displayName = companyResult
    ? `${companyResult.company.name} (${companyResult.representative.name})`
    : userResult?.name ?? 'User';
  const displayEmail = companyResult
    ? companyResult.representative.email
    : userResult?.email ?? '';
  const tempPassword =
    userResult?.temporaryPassword ?? companyResult?.representative.temporaryPassword;

  async function handleCopy() {
    if (!tempPassword) return;
    await navigator.clipboard.writeText(tempPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-xl border border-green-200 bg-green-50 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-700">
          ✓
        </span>
        <div className="text-sm">
          <p className="font-semibold text-green-900">
            Registered {displayName}
          </p>
          {displayEmail && (
            <p className="text-xs text-green-800">{displayEmail}</p>
          )}
          {tempPassword && (
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-green-800">
                Temp password:
              </span>
              <code className="rounded bg-white px-2 py-0.5 font-mono text-xs font-semibold text-foreground border border-green-200">
                {tempPassword}
              </code>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopy}
                className="h-6 px-2 text-xs"
              >
                {copied ? 'Copied!' : 'Copy'}
              </Button>
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="self-end text-xs font-medium text-green-800 hover:text-green-950 sm:self-start"
      >
        Dismiss
      </button>
    </div>
  );
}

interface RegisterMoreToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  description: string;
}

export function RegisterMoreToggle({
  checked,
  onChange,
  description,
}: RegisterMoreToggleProps) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 rounded border-border accent-primary focus:ring-2 focus:ring-ring"
      />
      <span className="flex flex-col">
        <span className="text-sm font-medium text-foreground">
          Register more
        </span>
        <span className="text-xs text-muted-foreground">{description}</span>
      </span>
    </label>
  );
}
