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
import { formatEnum } from '@/lib/utils';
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
            <Badge variant="primary">{company.industrySector}</Badge>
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
          <div className="flex items-center justify-between rounded-md bg-muted/60 px-3 py-2 text-xs">
            <span className="text-muted-foreground">Academic Year</span>
            <span className="font-semibold text-foreground">{company.academicYear}</span>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Qualification Criteria
            </p>
            <p className="text-xs leading-relaxed text-foreground">
              {company.criteria}
            </p>
          </div>

          <div className="text-xs text-muted-foreground">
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
