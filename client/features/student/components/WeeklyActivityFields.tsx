'use client';

import React from 'react';
import { Input } from '@/components/ui/input';
import type { WeeklyLogFieldsPayload } from '../types/student.types';

const COMPANY_WEEKDAYS: Array<{
  key: keyof WeeklyLogFieldsPayload;
  label: string;
}> = [
  { key: 'mondayActivity', label: 'Monday' },
  { key: 'tuesdayActivity', label: 'Tuesday' },
  { key: 'wednesdayActivity', label: 'Wednesday' },
  { key: 'thursdayActivity', label: 'Thursday' },
  { key: 'fridayActivity', label: 'Friday' },
];

const OWN_WEEKDAYS: Array<{
  key: keyof WeeklyLogFieldsPayload;
  label: string;
}> = [
  { key: 'saturdayActivity', label: 'Saturday' },
  { key: 'sundayActivity', label: 'Sunday' },
];

interface WeeklyActivityFieldsProps {
  values: WeeklyLogFieldsPayload;
  onChange: (next: WeeklyLogFieldsPayload) => void;
  disabled?: boolean;
}

export function WeeklyActivityFields({
  values,
  onChange,
  disabled = false,
}: WeeklyActivityFieldsProps) {
  const updateField = (key: keyof WeeklyLogFieldsPayload, value: string) => {
    onChange({
      ...values,
      [key]: value,
    });
  };

  const renderRows = (
    groupLabel: string,
    days: Array<{ key: keyof WeeklyLogFieldsPayload; label: string }>
  ) =>
    days.map((day, idx) => (
      <tr key={day.key} className="border-t border-border">
        {idx === 0 && (
          <td
            rowSpan={days.length}
            className="w-36 bg-muted/40 px-3 py-2.5 align-top text-xs font-semibold text-foreground"
          >
            {groupLabel}
          </td>
        )}
        <td className="w-28 px-3 py-2.5 align-top text-xs font-medium text-foreground">
          {day.label}
        </td>
        <td className="px-3 py-2">
          <textarea
            rows={2}
            disabled={disabled}
            value={values[day.key] ?? ''}
            onChange={(e) => updateField(day.key, e.target.value)}
            placeholder={`Describe your ${day.label} internship activities...`}
            className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </td>
      </tr>
    ));

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label
            htmlFor="weekStartDate"
            className="text-xs font-medium text-foreground"
          >
            Dates From
          </label>
          <Input
            id="weekStartDate"
            type="date"
            disabled={disabled}
            value={values.weekStartDate ?? ''}
            onChange={(e) => updateField('weekStartDate', e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label
            htmlFor="weekEndDate"
            className="text-xs font-medium text-foreground"
          >
            To
          </label>
          <Input
            id="weekEndDate"
            type="date"
            disabled={disabled}
            value={values.weekEndDate ?? ''}
            onChange={(e) => updateField('weekEndDate', e.target.value)}
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full border-collapse text-left">
          <thead className="bg-muted/60 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Day Scope</th>
              <th className="px-3 py-2">Weekday</th>
              <th className="px-3 py-2">Activities</th>
            </tr>
          </thead>
          <tbody>
            {renderRows('In your Company', COMPANY_WEEKDAYS)}
            {renderRows('By your own', OWN_WEEKDAYS)}
          </tbody>
        </table>
      </div>
    </div>
  );
}
