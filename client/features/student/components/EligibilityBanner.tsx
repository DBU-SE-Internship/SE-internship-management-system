'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatEnum } from '@/lib/utils';
import type { StudentEligibility } from '../types/student.types';

interface EligibilityBannerProps {
  eligibility: StudentEligibility;
}

export function EligibilityBanner({ eligibility }: EligibilityBannerProps) {
  return (
    <Card className="border-border bg-card">
      <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-foreground">
              {eligibility.fullName}
            </h2>
            <Badge variant="outline">{eligibility.studentId}</Badge>
            <Badge variant={eligibility.canApply ? 'success' : 'destructive'}>
              {eligibility.canApply ? 'Eligible to Apply' : 'Application Restricted'}
            </Badge>
          </div>

          <p className="text-xs text-muted-foreground">
            Department: <span className="font-medium text-foreground">{eligibility.department}</span>
            {' · '}
            Program: <span className="font-medium text-foreground">{formatEnum(eligibility.program)}</span>
            {' · '}
            Batch: <span className="font-medium text-foreground">{eligibility.batch}</span>
            {eligibility.gender && (
              <>
                {' · '}
                Gender: <span className="font-medium text-foreground">{formatEnum(eligibility.gender)}</span>
              </>
            )}
            {' · '}
            Academic Year: <span className="font-medium text-foreground">{eligibility.academicYear}</span>
            {eligibility.cgpa !== null && (
              <>
                {' · '}
                CGPA: <span className="font-medium text-foreground">{eligibility.cgpa.toFixed(2)}</span>
              </>
            )}
          </p>

          {!eligibility.canApply && eligibility.reasons.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-destructive">
              {eligibility.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant={eligibility.enrollmentStatus === 'ACTIVE' ? 'primary' : 'warning'}>
            Enrollment: {formatEnum(eligibility.enrollmentStatus)}
          </Badge>
          {eligibility.hasActivePlacement && (
            <Badge variant="secondary">Active Placement Assigned</Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
