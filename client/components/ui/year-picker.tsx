'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export interface YearPickerProps {
  label?: string;
  value: string;
  onChange: (year: string) => void;
  minYear?: number;
  maxYear?: number;
  required?: boolean;
  clearable?: boolean;
  emptyLabel?: string;
  error?: string;
  hint?: string;
  className?: string;
}

const DEFAULT_CURRENT_YEAR = new Date().getFullYear();

export function YearPicker({
  label = 'Batch',
  value,
  onChange,
  minYear = DEFAULT_CURRENT_YEAR - 15,
  maxYear = DEFAULT_CURRENT_YEAR + 5,
  required = false,
  clearable = false,
  emptyLabel = 'Select year',
  error,
  hint,
  className,
}: YearPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const pickerId = useId();

  const parsedYear = Number.parseInt(value, 10);
  const focusedYear = Number.isNaN(parsedYear)
    ? DEFAULT_CURRENT_YEAR
    : Math.min(maxYear, Math.max(minYear, parsedYear));

  const pastYear = focusedYear > minYear ? focusedYear - 1 : null;
  const futureYear = focusedYear < maxYear ? focusedYear + 1 : null;

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  function stepYear(delta: number) {
    const next = Math.min(maxYear, Math.max(minYear, focusedYear + delta));
    onChange(String(next));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!isOpen) {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
        event.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      stepYear(-1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      stepYear(1);
    } else if (event.key === 'Enter' || event.key === 'Escape') {
      event.preventDefault();
      setIsOpen(false);
    }
  }

  function handleWheel(event: React.WheelEvent<HTMLDivElement>) {
    event.preventDefault();
    if (event.deltaY < 0) {
      stepYear(-1);
    } else if (event.deltaY > 0) {
      stepYear(1);
    }
  }

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      className={cn('relative flex flex-col gap-1.5', className)}
    >
      {label && (
        <label htmlFor={pickerId} className="text-sm font-medium text-foreground">
          {label}
          {required && <span className="ml-1 text-destructive">*</span>}
        </label>
      )}

      <button
        id={pickerId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          'flex h-10 w-full items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground transition-colors',
          'focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring',
          error && 'border-destructive focus:ring-destructive'
        )}
      >
        <span className={cn('font-medium tabular-nums', !value && 'text-muted-foreground')}>
          {value || emptyLabel}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={cn(
            'h-4 w-4 text-muted-foreground transition-transform duration-150',
            isOpen && 'rotate-180'
          )}
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Select year"
          onWheel={handleWheel}
          className="absolute left-0 top-full z-50 mt-1.5 w-full rounded-lg border border-border bg-card p-2 shadow-lg"
        >
          <button
            type="button"
            disabled={pastYear === null}
            onClick={() => stepYear(-1)}
            aria-label="Previous year"
            className="flex w-full items-center justify-center rounded py-1 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
              <path
                fillRule="evenodd"
                d="M14.77 12.79a.75.75 0 01-1.06-.02L10 8.832 6.29 12.77a.75.75 0 11-1.08-1.04l4.25-4.5a.75.75 0 011.08 0l4.25 4.5a.75.75 0 01-.02 1.06z"
                clipRule="evenodd"
              />
            </svg>
          </button>

          <div className="my-1 flex flex-col gap-1 select-none">
            {clearable && (
              <button
                type="button"
                role="option"
                aria-selected={!value}
                onClick={() => {
                  onChange('');
                  setIsOpen(false);
                }}
                className={cn(
                  'w-full rounded-md py-1.5 text-center text-sm transition-colors hover:bg-muted/50',
                  !value ? 'font-semibold text-primary' : 'text-muted-foreground'
                )}
              >
                {emptyLabel}
              </button>
            )}
            {pastYear !== null ? (
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => onChange(String(pastYear))}
                className="w-full rounded-md py-1.5 text-center text-sm tabular-nums text-muted-foreground opacity-45 transition-all hover:bg-muted/50 hover:opacity-80"
              >
                {pastYear}
              </button>
            ) : (
              <div className="h-8" aria-hidden="true" />
            )}

            <button
              type="button"
              role="option"
              aria-selected={value === String(focusedYear)}
              onClick={() => setIsOpen(false)}
              className="w-full rounded-md border border-primary/25 bg-primary/10 py-2 text-center text-base font-semibold tabular-nums text-primary opacity-100 shadow-xs transition-all"
            >
              {focusedYear}
            </button>

            {futureYear !== null ? (
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => onChange(String(futureYear))}
                className="w-full rounded-md py-1.5 text-center text-sm tabular-nums text-muted-foreground opacity-45 transition-all hover:bg-muted/50 hover:opacity-80"
              >
                {futureYear}
              </button>
            ) : (
              <div className="h-8" aria-hidden="true" />
            )}
          </div>

          <button
            type="button"
            disabled={futureYear === null}
            onClick={() => stepYear(1)}
            aria-label="Next year"
            className="flex w-full items-center justify-center rounded py-1 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
