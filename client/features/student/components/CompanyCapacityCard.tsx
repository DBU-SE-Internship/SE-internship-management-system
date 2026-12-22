'use client';

import React from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate, formatEnum } from '@/lib/utils';
import type { AvailableCompanyCapacityItem } from '../types/student.types';

interface CompanyCapacityCardProps {
  company: AvailableCompanyCapacityItem;
  canApply: boolean;
  studentCgpa?: number | null;
  isExpanded: boolean;
  onToggleDetails: () => void;
  onSelectApply: (company: AvailableCompanyCapacityItem) => void;
}

export function CompanyCapacityCard({
  company,
  canApply,
  studentCgpa = null,
  isExpanded,
  onToggleDetails,
  onSelectApply,
}: CompanyCapacityCardProps) {
  const missingProfileCgpa = company.minimumGpa !== null && studentCgpa === null;
  const belowMinimumGpa =
    company.minimumGpa !== null &&
    studentCgpa !== null &&
    studentCgpa < company.minimumGpa;

  const isApplyDisabled =
    !canApply ||
    company.hasApplied ||
    company.remainingSlots <= 0 ||
    belowMinimumGpa;

  const showSeparateCriteria =
    Boolean(company.criteria.trim()) &&
    company.criteria.trim() !== company.description.trim();

  return (
    <div className="bg-card">
      <div className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onToggleDetails}
          aria-expanded={isExpanded}
          className="flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <p className="text-base font-semibold leading-snug text-foreground">
            {company.title || company.companyName}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {company.companyName} · {company.location || company.address} ·{' '}
            {company.remainingSlots} / {company.totalSlots} Slots Open
          </p>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {company.hasApplied && company.applicationStatus ? (
            <Badge variant="secondary">
              Applied ({formatEnum(company.applicationStatus)})
            </Badge>
          ) : company.applicationStatus === 'WITHDRAWN' ? (
            <Badge variant="outline">Previously Withdrawn</Badge>
          ) : belowMinimumGpa && company.minimumGpa !== null ? (
            <Badge variant="destructive">
              Requires CGPA ≥ {company.minimumGpa.toFixed(2)}
            </Badge>
          ) : missingProfileCgpa && company.minimumGpa !== null ? (
            <Badge variant="warning">
              CGPA Unrecorded (Min {company.minimumGpa.toFixed(2)})
            </Badge>
          ) : null}

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onToggleDetails}
          >
            {isExpanded ? 'Hide Details' : 'More Details'}
          </Button>

          <RoleGuard allowedRoles={['STUDENT']}>
            <Button
              type="button"
              size="sm"
              variant={company.hasApplied ? 'outline' : 'primary'}
              disabled={isApplyDisabled}
              onClick={() => onSelectApply(company)}
            >
              {company.hasApplied ? 'Already Applied' : 'Apply Now'}
            </Button>
          </RoleGuard>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-4 border-t border-border bg-muted/20 px-5 py-4 text-sm">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="primary">{company.industrySector}</Badge>
            <Badge variant={company.isPaid ? 'secondary' : 'outline'}>
              {company.isPaid ? 'Paid' : 'Academic'}
            </Badge>
            {company.specialization && (
              <Badge variant="outline">{company.specialization}</Badge>
            )}
            <Badge variant={company.remainingSlots > 2 ? 'success' : 'warning'}>
              {company.remainingSlots} / {company.totalSlots} Slots Open
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-md border border-border bg-card px-4 py-3 text-xs sm:grid-cols-4">
            <div>
              <p className="text-muted-foreground">Internship Location</p>
              <p className="mt-0.5 font-semibold text-foreground">
                {company.location || company.address}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Duration</p>
              <p className="mt-0.5 font-semibold text-foreground">
                {company.duration}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Minimum GPA</p>
              <p
                className={
                  belowMinimumGpa
                    ? 'mt-0.5 font-semibold text-destructive'
                    : 'mt-0.5 font-semibold text-foreground'
                }
              >
                {company.minimumGpa !== null
                  ? `≥ ${company.minimumGpa.toFixed(2)}`
                  : 'No minimum'}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Deadline</p>
              <p className="mt-0.5 font-semibold text-foreground">
                {formatDate(company.applicationDeadline)}
              </p>
            </div>
          </div>

          {(company.maleCapacity !== null || company.femaleCapacity !== null) && (
            <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Quota Split:</span>
              <span>Male: {company.maleCapacity ?? 0}</span>
              <span>·</span>
              <span>Female: {company.femaleCapacity ?? 0}</span>
              <span>·</span>
              <span>Total: {company.totalSlots}</span>
            </div>
          )}

          {company.description && (
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Opportunity Description
              </p>
              <p className="text-xs leading-relaxed text-foreground">
                {company.description}
              </p>
            </div>
          )}

          {company.availablePositions.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Available Positions
              </p>
              <ul className="space-y-1 text-xs text-foreground">
                {company.availablePositions.map((position) => (
                  <li key={position} className="flex items-start gap-1.5">
                    <span className="text-primary" aria-hidden="true">
                      •
                    </span>
                    <span>{position}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {company.requiredSkills.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Required Skills
              </p>
              <div className="flex flex-wrap gap-1.5">
                {company.requiredSkills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-primary-light px-2.5 py-0.5 text-[11px] font-medium text-primary"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {showSeparateCriteria && (
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Application Criteria
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {company.criteria}
              </p>
            </div>
          )}

          <div className="text-xs text-muted-foreground">
            Academic Year:{' '}
            <span className="font-medium text-foreground">
              {company.academicYear}
            </span>
            {company.contactEmail ? (
              <>
                {' · '}
                Contact:{' '}
                <span className="text-foreground">{company.contactEmail}</span>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
