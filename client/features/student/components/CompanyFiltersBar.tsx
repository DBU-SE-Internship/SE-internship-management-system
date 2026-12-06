'use client';

import React, { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type {
  CompanyFilterOptions,
  CompanySearchFilters,
} from '../types/student.types';

interface CompanyFiltersBarProps {
  filters: CompanySearchFilters;
  options: CompanyFilterOptions;
  onFilterChange: (patch: Partial<CompanySearchFilters>) => void;
  onReset: () => void;
}

export function CompanyFiltersBar({
  filters,
  options,
  onFilterChange,
  onReset,
}: CompanyFiltersBarProps) {
  const [searchInput, setSearchInput] = useState(filters.search ?? '');

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== (filters.search ?? '')) {
        onFilterChange({ search: searchInput });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, filters.search, onFilterChange]);

  const handleReset = () => {
    setSearchInput('');
    onReset();
  };

  const hasActiveFilters = Boolean(
    filters.search || filters.industrySector || filters.academicYear
  );

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <div className="md:col-span-2">
          <Input
            label="Search Companies"
            name="companySearch"
            placeholder="Search by company name, sector, location, or criteria..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="sectorFilter"
            className="block text-sm font-medium text-foreground"
          >
            Industry Sector
          </label>
          <select
            id="sectorFilter"
            value={filters.industrySector ?? ''}
            onChange={(e) =>
              onFilterChange({ industrySector: e.target.value || undefined })
            }
            className="flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">All Sectors</option>
            {options.sectors.map((sector) => (
              <option key={sector} value={sector}>
                {sector}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="yearFilter"
            className="block text-sm font-medium text-foreground"
          >
            Academic Year
          </label>
          <select
            id="yearFilter"
            value={filters.academicYear ?? ''}
            onChange={(e) =>
              onFilterChange({ academicYear: e.target.value || undefined })
            }
            className="flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">All Academic Years</option>
            {options.academicYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <div className="flex items-center gap-2">
          <label htmlFor="sortBy" className="text-xs font-medium text-muted-foreground">
            Sort by:
          </label>
          <select
            id="sortBy"
            value={`${filters.sortBy ?? 'createdAt'}:${filters.order ?? 'desc'}`}
            onChange={(e) => {
              const [sortBy, order] = e.target.value.split(':') as [
                CompanySearchFilters['sortBy'],
                'asc' | 'desc',
              ];
              onFilterChange({ sortBy, order });
            }}
            className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="createdAt:desc">Newest Approved</option>
            <option value="remainingSlots:desc">Most Slots Available</option>
            <option value="companyName:asc">Company Name (A–Z)</option>
            <option value="companyName:desc">Company Name (Z–A)</option>
          </select>
        </div>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={handleReset}>
            Clear Filters
          </Button>
        )}
      </div>
    </div>
  );
}
