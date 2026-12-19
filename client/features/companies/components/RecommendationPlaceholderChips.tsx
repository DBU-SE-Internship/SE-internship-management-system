'use client';

import React from 'react';
import { RECOMMENDATION_TEMPLATE_PLACEHOLDERS } from '../utils/recommendation-placeholders';

interface RecommendationPlaceholderChipsProps {
  onInsert: (token: string) => void;
}

export function RecommendationPlaceholderChips({
  onInsert,
}: RecommendationPlaceholderChipsProps) {
  return (
    <div className="space-y-1.5 rounded-md border border-border bg-muted/20 p-2.5">
      <p className="text-[11px] font-medium text-muted-foreground">
        Dynamic placeholders (auto-filled from student &amp; internship data — click to insert):
      </p>
      <div className="flex flex-wrap gap-1.5">
        {RECOMMENDATION_TEMPLATE_PLACEHOLDERS.map((item) => (
          <button
            key={item.token}
            type="button"
            onClick={() => onInsert(item.token)}
            title={`Insert ${item.token} (${item.label})`}
            className="rounded border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-foreground transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary"
          >
            {item.token}
          </button>
        ))}
      </div>
    </div>
  );
}
