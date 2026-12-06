'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export const INDUSTRY_SECTOR_OPTIONS = [
  'Software & Information Technology',
  'Telecommunications',
  'Banking & Financial Services',
  'FinTech & Digital Payments',
  'E-Commerce & Retail Tech',
  'Healthcare & HealthTech',
  'Education & EdTech',
  'Government & Public Sector',
  'Manufacturing & Industrial Engineering',
  'Energy, Utilities & CleanTech',
  'Logistics & Transportation',
  'Media & Digital Marketing',
  'Consulting & Professional Services',
  'Non-Profit / NGO & Research',
] as const;

export interface IndustrySectorComboboxProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
}

export function IndustrySectorCombobox({
  label = 'Industry Sector',
  value,
  onChange,
  placeholder = 'Select or type an industry sector',
  required = false,
  error,
  hint,
  className,
}: IndustrySectorComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const listboxId = useId();

  const filteredOptions = useMemo(() => {
    const query = value.trim().toLowerCase();
    if (!query) return [...INDUSTRY_SECTOR_OPTIONS];
    return INDUSTRY_SECTOR_OPTIONS.filter((sector) =>
      sector.toLowerCase().includes(query)
    );
  }, [value]);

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

  function selectOption(option: string) {
    onChange(option);
    setIsOpen(false);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!isOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      setIsOpen(true);
      setHighlightedIndex(0);
      return;
    }

    if (!isOpen) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length > 0 ? (prev + 1) % filteredOptions.length : 0
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length > 0
          ? (prev - 1 + filteredOptions.length) % filteredOptions.length
          : 0
      );
    } else if (event.key === 'Enter') {
      if (filteredOptions[highlightedIndex]) {
        event.preventDefault();
        selectOption(filteredOptions[highlightedIndex]);
      } else {
        setIsOpen(false);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setIsOpen(false);
    }
  }

  return (
    <div ref={containerRef} className={cn('relative flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-foreground">
          {label}
          {required && <span className="ml-1 text-destructive">*</span>}
        </label>
      )}

      <div className="relative">
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-invalid={Boolean(error)}
          value={value}
          placeholder={placeholder}
          onFocus={() => {
            setIsOpen(true);
            setHighlightedIndex(0);
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
            setHighlightedIndex(0);
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            'h-10 w-full rounded-md border border-border bg-background py-2 pl-3 pr-9 text-sm text-foreground placeholder:text-muted-foreground transition-colors',
            'focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring',
            error && 'border-destructive focus:ring-destructive'
          )}
        />

        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle industry sector options"
          onClick={() => setIsOpen((prev) => !prev)}
          className="absolute inset-y-0 right-0 flex items-center px-2.5 text-muted-foreground hover:text-foreground"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="currentColor"
            className={cn(
              'h-4 w-4 transition-transform duration-150',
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
      </div>

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Industry sectors"
          className="absolute left-0 top-full z-50 mt-1.5 max-h-56 w-full overflow-y-auto rounded-lg border border-border bg-card p-1.5 shadow-lg"
        >
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option, index) => {
              const isSelected = value.trim().toLowerCase() === option.toLowerCase();
              const isHighlighted = index === highlightedIndex;
              return (
                <li key={option} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => selectOption(option)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors',
                      isSelected
                        ? 'bg-primary/10 font-semibold text-primary'
                        : isHighlighted
                          ? 'bg-muted/70 text-foreground'
                          : 'text-foreground hover:bg-muted/50'
                    )}
                  >
                    <span className="truncate">{option}</span>
                    {isSelected && (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="h-4 w-4 shrink-0 text-primary"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </button>
                </li>
              );
            })
          ) : (
            <li className="px-3 py-2 text-xs text-muted-foreground">
              Custom sector: <span className="font-medium text-foreground">&ldquo;{value.trim()}&rdquo;</span>
            </li>
          )}
        </ul>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
