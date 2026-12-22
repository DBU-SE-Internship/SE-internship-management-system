'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getMyProfile } from '../api/auth.api';
import type { UserProfileData } from '../types/auth.types';
import { AccountProfileSection } from './AccountProfileSection';
import { SecuritySettingsSection } from './SecuritySettingsSection';

type SettingsTab = 'profile' | 'security';

export function SettingsWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab: SettingsTab = tabParam === 'security' ? 'security' : 'profile';

  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const response = await getMyProfile();
      setProfile(response.data);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Unable to load your account profile.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getMyProfile()
      .then((response) => {
        if (active) {
          setProfile(response.data);
          setLoadError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : 'Unable to load your account profile.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleTabChange = (tab: SettingsTab) => {
    router.replace(`/settings?tab=${tab}`, { scroll: false });
  };

  if (isLoading) {
    return <PageLoader message="Loading your account settings..." />;
  }

  if (loadError || !profile) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 py-6">
        <Alert variant="error" title="Could not load settings">
          {loadError ?? 'Profile data is unavailable.'}
        </Alert>
        <Button type="button" variant="outline" onClick={loadProfile}>
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Account Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          View your institutional profile, update your phone number, and manage
          your password and active sessions.
        </p>
      </div>

      {/* Tab Bar */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="flex items-center gap-2 border-b border-border"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'profile'}
          onClick={() => handleTabChange('profile')}
          className={cn(
            'border-b-2 px-4 py-2.5 text-sm font-medium transition-colors',
            activeTab === 'profile'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          Profile &amp; Contact
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'security'}
          onClick={() => handleTabChange('security')}
          className={cn(
            'border-b-2 px-4 py-2.5 text-sm font-medium transition-colors',
            activeTab === 'security'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          Security &amp; Password
        </button>
      </div>

      {activeTab === 'profile' ? (
        <AccountProfileSection
          profile={profile}
          onProfileUpdated={setProfile}
        />
      ) : (
        <SecuritySettingsSection />
      )}
    </div>
  );
}
