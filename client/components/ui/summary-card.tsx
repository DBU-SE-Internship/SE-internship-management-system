'use client';

import React from 'react';
import { LoadingSpinner } from '@/components/feedback/loading-spinner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface SummaryCardProps {
  title: string;
  value: string | number | undefined;
  description?: string;
  isLoading: boolean;
}

export function SummaryCard({
  title,
  value,
  description,
  isLoading,
}: SummaryCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <LoadingSpinner label={`Loading ${title.toLowerCase()}`} />
        ) : (
          <>
            <p className="text-3xl font-semibold text-foreground">
              {value ?? '—'}
            </p>
            {description && (
              <p className="mt-1 text-xs text-muted-foreground">{description}</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
