'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PaginationMeta } from '@/types/api.types';
import {
  fetchAvailableCompanies,
  fetchCompanyFilters,
  fetchStudentApplications,
  fetchStudentEligibility,
  submitInternshipApplication,
  uploadStudentCertificate,
  uploadStudentResume,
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
  UploadedResumeResult,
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

    async function loadMetadata() {
      try {
        const [options, eligibilityResult] = await Promise.all([
          fetchCompanyFilters(),
          fetchStudentEligibility(),
        ]);
        if (!active) return;
        setFilterOptions(options);
        setEligibility(eligibilityResult);
      } catch (error) {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load student eligibility details.';
        setErrorMessage(message);
      }
    }

    void loadMetadata();
    return () => {
      active = false;
    };
  }, [refreshCounter]);

  useEffect(() => {
    let active = true;

    async function loadList() {
      try {
        const result = await fetchAvailableCompanies(filters);
        if (!active) return;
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
  }, [filters, refreshCounter]);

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
    setIsApplicationsLoading(true);
    setErrorMessage(null);
    setApplicationsError(null);
    setRefreshCounter((prev) => prev + 1);
  }, []);

  const uploadResume = useCallback(
    async (file: File): Promise<UploadedResumeResult> => {
      return uploadStudentResume(file);
    },
    []
  );

  const uploadCertificate = useCallback(
    async (file: File): Promise<UploadedResumeResult> => {
      return uploadStudentCertificate(file);
    },
    []
  );

  const submitApplication = useCallback(
    async (payload: SubmitApplicationPayload): Promise<StudentApplicationItem> => {
      setIsSubmitting(true);
      try {
        const created = await submitInternshipApplication(payload);
        setIsLoading(true);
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
    uploadResume,
    uploadCertificate,
    submitApplication,
    withdrawApplication,
    refresh,
  };
}
