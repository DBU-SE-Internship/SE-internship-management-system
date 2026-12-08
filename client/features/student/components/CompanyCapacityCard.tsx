'use client';

import React from 'react';
import { RoleGuard } from '@/components/auth/role-guard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDate, formatEnum } from '@/lib/utils';
import type { AvailableCompanyCapacityItem } from '../types/student.types';

interface CompanyCapacityCardProps {
  company: AvailableCompanyCapacityItem;
  canApply: boolean;
  studentCgpa?: number | null;
  onSelectApply: (company: AvailableCompanyCapacityItem) => void;
}

export function CompanyCapacityCard({
  company,
  canApply,
  studentCgpa = null,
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
    <Card className="flex h-full flex-col justify-between transition-shadow hover:shadow-md">
      <div>
        <CardHeader className="space-y-2 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="primary">{company.industrySector}</Badge>
              <Badge variant={company.isPaid ? 'secondary' : 'outline'}>
                {company.isPaid ? 'Paid' : 'Academic'}
              </Badge>
              {company.specialization && (
                <Badge variant="outline">{company.specialization}</Badge>
              )}
            </div>
            <Badge variant={company.remainingSlots > 2 ? 'success' : 'warning'}>
              {company.remainingSlots} / {company.totalSlots} Slots Open
            </Badge>
          </div>

          <CardTitle className="text-base leading-snug">
            {company.title || company.companyName}
          </CardTitle>
          <CardDescription>
            {company.companyName} · {company.location || company.address}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-2 rounded-md bg-muted/60 px-3 py-2 text-xs">
            <div>
              <p className="text-muted-foreground">Internship Location</p>
              <p className="font-semibold text-foreground">
                {company.location || company.address}
              </p>
            </div>
            <div className="text-right">
              <p className="text-muted-foreground">Duration</p>
              <p className="font-semibold text-foreground">{company.duration}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Minimum GPA</p>
              <p
                className={
                  belowMinimumGpa
                    ? 'font-semibold text-destructive'
                    : 'font-semibold text-foreground'
                }
              >
                {company.minimumGpa !== null
                  ? `≥ ${company.minimumGpa.toFixed(2)}`
                  : 'No minimum'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-muted-foreground">Deadline</p>
              <p className="font-semibold text-foreground">
                {formatDate(company.applicationDeadline)}
              </p>
            </div>
          </div>

          {(company.maleCapacity !== null || company.femaleCapacity !== null) && (
            <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground">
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
                {company.availablePositions.slice(0, 4).map((position) => (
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
            <span className="font-medium text-foreground">{company.academicYear}</span>
            {company.contactEmail ? (
              <>
                {' · '}
                Contact: <span className="text-foreground">{company.contactEmail}</span>
              </>
            ) : null}
          </div>
        </CardContent>
      </div>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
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
            CGPA Unrecorded (Dept. Review · Min {company.minimumGpa.toFixed(2)})
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground">Approved Opportunity</span>
        )}

        <RoleGuard allowedRoles={['STUDENT']}>
          <Button
            size="sm"
            variant={company.hasApplied ? 'outline' : 'primary'}
            disabled={isApplyDisabled}
            onClick={() => onSelectApply(company)}
          >
            {company.hasApplied ? 'Already Applied' : 'Apply Now'}
          </Button>
        </RoleGuard>
      </CardFooter>
    </Card>
  );
}
