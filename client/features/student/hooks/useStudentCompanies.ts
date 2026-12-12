'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PaginationMeta } from '@/types/api.types';
import {
  fetchAvailableCompanies,
  fetchCompanyFilters,
  fetchStudentApplications,
  fetchStudentEligibility,
  submitInternshipApplication,
  withdrawInternshipApplication,
} from '../api/student.api';
import type {
  ApplicationStatus,
  AvailableCompanyCapacityItem,
  CompanyFilterOptions,
  CompanySearchFilters,
  StudentApplicationItem,
  StudentEligibility,
  SubmitApplicationPayload,
} from '../types/student.types';

const DEFAULT_FILTERS: CompanySearchFilters = {
  page: 1,
  limit: 6,
  search: '',
  industrySector: '',
  academicYear: '',
  sortBy: 'createdAt',
  order: 'desc',
};

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 6,
  totalItems: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

export function useStudentCompanies() {
  const [filters, setFilters] = useState<CompanySearchFilters>(DEFAULT_FILTERS);
  const [companies, setCompanies] = useState<AvailableCompanyCapacityItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [filterOptions, setFilterOptions] = useState<CompanyFilterOptions>({
    sectors: [],
    academicYears: [],
  });
  const [eligibility, setEligibility] = useState<StudentEligibility | null>(null);
  const [isEligibilityLoading, setIsEligibilityLoading] = useState(true);
  const [eligibilityError, setEligibilityError] = useState<string | null>(null);
  const [allApplications, setAllApplications] = useState<StudentApplicationItem[]>([]);
  const [applicationStatusFilter, setApplicationStatusFilter] = useState<
    ApplicationStatus | undefined
  >(undefined);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isApplicationsLoading, setIsApplicationsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [applicationsError, setApplicationsError] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState<number>(0);

  useEffect(() => {
    let active = true;

    async function loadEligibility() {
      try {
        const eligibilityResult = await fetchStudentEligibility();
        if (!active) return;
        setEligibility(eligibilityResult);
        setEligibilityError(null);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load student eligibility details.';
        setEligibilityError(message);
      } finally {
        if (active) setIsEligibilityLoading(false);
      }
    }

    void loadEligibility();
    return () => {
      active = false;
    };
  }, [refreshCounter]);

  useEffect(() => {
    let active = true;

    async function loadList() {
      if (isEligibilityLoading || !eligibility) return;
      if (!eligibility.applicationCycle.canAccessOpportunities) return;

      try {
        const [options, result] = await Promise.all([
          fetchCompanyFilters(),
          fetchAvailableCompanies(filters),
        ]);
        if (!active) return;
        setFilterOptions(options);
        setCompanies(result.items);
        setPagination(result.pagination);
        setErrorMessage(null);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load available internship companies.';
        setErrorMessage(message);
        void fetchStudentEligibility()
          .then((result) => {
            if (active) setEligibility(result);
          })
          .catch((eligibilityLoadError: unknown) => {
            if (active) {
              setEligibilityError(
                eligibilityLoadError instanceof Error
                  ? eligibilityLoadError.message
                  : 'Unable to refresh student opportunity access.'
              );
            }
          });
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadList();
    return () => {
      active = false;
    };
  }, [eligibility, filters, isEligibilityLoading, refreshCounter]);

  useEffect(() => {
    let active = true;

    async function loadApplications() {
      try {
        const result = await fetchStudentApplications();
        if (!active) return;
        setAllApplications(result);
        setApplicationsError(null);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load your submitted applications.';
        setApplicationsError(message);
      } finally {
        if (active) {
          setIsApplicationsLoading(false);
        }
      }
    }

    void loadApplications();
    return () => {
      active = false;
    };
  }, [refreshCounter]);

  const applications = useMemo(() => {
    if (!applicationStatusFilter) return allApplications;
    return allApplications.filter((app) => app.status === applicationStatusFilter);
  }, [allApplications, applicationStatusFilter]);

  const usedPriorities = useMemo(
    () =>
      allApplications
        .filter((app) => app.status === 'PENDING' || app.status === 'APPROVED')
        .map((app) => app.priority),
    [allApplications]
  );

  const updateFilters = useCallback((patch: Partial<CompanySearchFilters>) => {
    setIsLoading(true);
    setErrorMessage(null);
    setFilters((prev) => ({
      ...prev,
      ...patch,
      page: patch.page ?? 1,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setFilters(DEFAULT_FILTERS);
  }, []);

  const changeApplicationStatusFilter = useCallback(
    (status?: ApplicationStatus) => {
      setApplicationStatusFilter(status);
    },
    []
  );

  const refresh = useCallback(() => {
    setIsLoading(true);
    setIsEligibilityLoading(true);
    setIsApplicationsLoading(true);
    setErrorMessage(null);
    setEligibilityError(null);
    setApplicationsError(null);
    setRefreshCounter((prev) => prev + 1);
  }, []);

  const submitApplication = useCallback(
    async (payload: SubmitApplicationPayload): Promise<StudentApplicationItem> => {
      setIsSubmitting(true);
      try {
        const created = await submitInternshipApplication(payload);
        setIsLoading(true);
        setIsEligibilityLoading(true);
        setIsApplicationsLoading(true);
        setRefreshCounter((prev) => prev + 1);
        return created;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const withdrawApplication = useCallback(
    async (applicationId: string): Promise<StudentApplicationItem> => {
      setWithdrawingId(applicationId);
      try {
        const updated = await withdrawInternshipApplication(applicationId);
        setIsLoading(true);
        setIsEligibilityLoading(true);
        setIsApplicationsLoading(true);
        setRefreshCounter((prev) => prev + 1);
        return updated;
      } finally {
        setWithdrawingId(null);
      }
    },
    []
  );

  return {
    companies,
    pagination,
    filters,
    filterOptions,
    eligibility,
    isEligibilityLoading,
    eligibilityError,
    applications,
    totalApplicationsCount: allApplications.length,
    usedPriorities,
    applicationStatusFilter,
    isLoading,
    isApplicationsLoading,
    isSubmitting,
    withdrawingId,
    errorMessage,
    applicationsError,
    updateFilters,
    resetFilters,
    changeApplicationStatusFilter,
    submitApplication,
    withdrawApplication,
    refresh,
  };
}
