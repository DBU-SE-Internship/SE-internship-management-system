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
  onSelectApply: (company: AvailableCompanyCapacityItem) => void;
}

export function CompanyCapacityCard({
  company,
  canApply,
  onSelectApply,
}: CompanyCapacityCardProps) {
  const isApplyDisabled =
    !canApply || company.hasApplied || company.remainingSlots <= 0;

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
            </div>
            <Badge variant={company.remainingSlots > 2 ? 'success' : 'warning'}>
              {company.remainingSlots} / {company.totalSlots} Slots Open
            </Badge>
          </div>
          <CardTitle className="text-base leading-snug">
            {company.companyName}
          </CardTitle>
          <CardDescription>{company.address}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-2 rounded-md bg-muted/60 px-3 py-2 text-xs">
            <div>
              <p className="text-muted-foreground">Duration</p>
              <p className="font-semibold text-foreground">{company.duration}</p>
            </div>
            <div className="text-right">
              <p className="text-muted-foreground">Deadline</p>
              <p className="font-semibold text-foreground">
                {formatDate(company.applicationDeadline)}
              </p>
            </div>
          </div>

          {company.availablePositions.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Available Positions
              </p>
              <ul className="space-y-1 text-xs text-foreground">
                {company.availablePositions.slice(0, 3).map((position) => (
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

          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Who Can Apply &amp; Criteria
            </p>
            <p className="text-xs leading-relaxed text-foreground">
              {company.criteria}
            </p>
          </div>

          {company.benefits.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                What You&apos;ll Gain
              </p>
              <div className="flex flex-wrap gap-1.5">
                {company.benefits.slice(0, 3).map((benefit) => (
                  <span
                    key={benefit}
                    className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground"
                  >
                    {benefit}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="text-xs text-muted-foreground">
            Academic Year: <span className="font-medium text-foreground">{company.academicYear}</span>
            {' · '}
            Contact: <span className="text-foreground">{company.contactEmail}</span>
          </div>
        </CardContent>
      </div>

      <CardFooter className="flex items-center justify-between gap-2 border-t border-border pt-4">
        {company.hasApplied && company.applicationStatus ? (
          <Badge variant="secondary">
            Applied ({formatEnum(company.applicationStatus)})
          </Badge>
        ) : company.applicationStatus === 'WITHDRAWN' ? (
          <Badge variant="outline">Previously Withdrawn</Badge>
        ) : (
          <span className="text-xs text-muted-foreground">
            Approved Partner
          </span>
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
