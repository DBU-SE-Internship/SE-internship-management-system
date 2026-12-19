'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  completeMyCompanyProfile,
  getMyCompanyProfile,
  getMyCompanyVerificationStatus,
  updateMyCompanyProfile,
} from '../api/companies.api';
import type {
  CompanyProfileDetail,
  CompanyVerificationStatusDetail,
  CompleteCompanyProfileDTO,
  UpdateCompanyProfileDTO,
} from '../types/companies.types';

interface UseCompanyProfileResult {
  profile: CompanyProfileDetail | null;
  verificationStatus: CompanyVerificationStatusDetail | null;
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  completeProfile: (dto: CompleteCompanyProfileDTO) => Promise<CompanyProfileDetail>;
  updateProfile: (dto: UpdateCompanyProfileDTO) => Promise<CompanyProfileDetail>;
}

export function useCompanyProfile(): UseCompanyProfileResult {
  const [profile, setProfile] = useState<CompanyProfileDetail | null>(null);
  const [verificationStatus, setVerificationStatus] =
    useState<CompanyVerificationStatusDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCompanyData = useCallback(async () => {
    const [profileData, verificationData] = await Promise.all([
      getMyCompanyProfile(),
      getMyCompanyVerificationStatus(),
    ]);
    return { profileData, verificationData };
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { profileData, verificationData } = await fetchCompanyData();
      setProfile(profileData);
      setVerificationStatus(verificationData);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to load company profile.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [fetchCompanyData]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitial(): Promise<void> {
      try {
        const { profileData, verificationData } = await fetchCompanyData();
        if (!cancelled) {
          setProfile(profileData);
          setVerificationStatus(verificationData);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : 'Unable to load company profile.';
          setError(message);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadInitial();

    return () => {
      cancelled = true;
    };
  }, [fetchCompanyData]);

  const completeProfile = useCallback(
    async (dto: CompleteCompanyProfileDTO): Promise<CompanyProfileDetail> => {
      setIsSubmitting(true);
      try {
        const updated = await completeMyCompanyProfile(dto);
        setProfile(updated);
        const verificationData = await getMyCompanyVerificationStatus();
        setVerificationStatus(verificationData);
        return updated;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const updateProfile = useCallback(
    async (dto: UpdateCompanyProfileDTO): Promise<CompanyProfileDetail> => {
      setIsSubmitting(true);
      try {
        const updated = await updateMyCompanyProfile(dto);
        setProfile(updated);
        const verificationData = await getMyCompanyVerificationStatus();
        setVerificationStatus(verificationData);
        return updated;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  return {
    profile,
    verificationStatus,
    isLoading,
    isSubmitting,
    error,
    refresh,
    completeProfile,
    updateProfile,
  };
}
