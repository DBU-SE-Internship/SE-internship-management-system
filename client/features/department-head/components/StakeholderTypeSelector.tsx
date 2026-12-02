'use client';

import React from 'react';
import type { StakeholderType } from '../types/department-head.types';

interface StakeholderOption {
  type: StakeholderType;
  label: string;
  description: string;
  icon: string;
  borderActive: string;
  bgActive: string;
  badgeColor: string;
  badgeLabel: string;
}

const OPTIONS: StakeholderOption[] = [
  {
    type: 'STUDENT',
    label: 'Student',
    description: 'Register a new student for the internship program.',
    icon: '🎓',
    borderActive: 'border-primary',
    bgActive: 'bg-primary-light',
    badgeColor: 'bg-primary-light text-primary',
    badgeLabel: 'University Member',
  },
  {
    type: 'MENTOR',
    label: 'Academic Mentor',
    description: 'Register a faculty member as an academic mentor.',
    icon: '👨‍🏫',
    borderActive: 'border-primary',
    bgActive: 'bg-primary-light',
    badgeColor: 'bg-primary-light text-primary',
    badgeLabel: 'University Member',
  },
  {
    type: 'COMPANY',
    label: 'Company',
    description: 'Register a partner company and its representative.',
    icon: '🏢',
    borderActive: 'border-secondary',
    bgActive: 'bg-secondary-light',
    badgeColor: 'bg-secondary-light text-secondary-foreground',
    badgeLabel: 'Industry Partner',
  },
];

interface StakeholderTypeSelectorProps {
  selected: StakeholderType | null;
  onChange: (type: StakeholderType) => void;
}

export function StakeholderTypeSelector({ selected, onChange }: StakeholderTypeSelectorProps) {
  return (
    <fieldset>
      <legend className="sr-only">Select stakeholder type</legend>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {OPTIONS.map((opt) => {
          const isSelected = selected === opt.type;
          return (
            <button
              key={opt.type}
              type="button"
              onClick={() => onChange(opt.type)}
              aria-pressed={isSelected}
              className={[
                'group relative flex flex-col items-start gap-3 rounded-xl border-2 p-5 text-left transition-all duration-150',
                isSelected
                  ? `${opt.borderActive} ${opt.bgActive} shadow-sm`
                  : 'border-border bg-white hover:border-primary hover:shadow-sm',
              ].join(' ')}
            >
              {/* Badge top-right */}
              <span
                className={[
                  'absolute right-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-medium',
                  opt.badgeColor,
                ].join(' ')}
              >
                {opt.badgeLabel}
              </span>

              {/* Icon */}
              <span className="text-3xl" aria-hidden="true">{opt.icon}</span>

              {/* Text */}
              <div>
                <p className="font-semibold text-foreground">{opt.label}</p>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                  {opt.description}
                </p>
              </div>

              {/* Selected indicator */}
              {isSelected && (
                <span className="absolute bottom-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white text-[10px] font-bold">
                  ✓
                </span>
              )}

              <input
                type="radio"
                name="stakeholderType"
                value={opt.type}
                checked={isSelected}
                onChange={() => onChange(opt.type)}
                className="sr-only"
                aria-label={opt.label}
              />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
