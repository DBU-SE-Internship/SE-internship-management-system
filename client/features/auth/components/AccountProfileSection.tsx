'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/feedback/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatDate, formatEnum } from '@/lib/utils';
import { updateMyProfile } from '../api/auth.api';
import {
  updateProfileSchema,
  type UpdateProfileFormValues,
} from '../schemas/auth.schema';
import type { UserProfileData } from '../types/auth.types';

interface AccountProfileSectionProps {
  profile: UserProfileData;
  onProfileUpdated: (updated: UserProfileData) => void;
}

interface DetailRowProps {
  label: string;
  value: string;
}

function DetailRow({ label, value }: DetailRowProps) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}

export function AccountProfileSection({
  profile,
  onProfileUpdated,
}: AccountProfileSectionProps) {
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      phoneNumber: profile.phoneNumber ?? '',
    },
  });

  useEffect(() => {
    reset({ phoneNumber: profile.phoneNumber ?? '' });
  }, [profile.phoneNumber, reset]);

  const onSubmit = async (values: UpdateProfileFormValues) => {
    setSaveMessage(null);
    setSaveError(null);
    try {
      const normalized = values.phoneNumber.trim();
      const response = await updateMyProfile({
        phoneNumber: normalized.length > 0 ? normalized : null,
      });
      onProfileUpdated(response.data);
      reset({ phoneNumber: response.data.phoneNumber ?? '' });
      setSaveMessage('Contact information updated successfully.');
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Unable to update contact information.'
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Institutional Account Identity */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle className="text-lg">Institutional Identity</CardTitle>
            <CardDescription>
              Core account details provisioned by your administrator.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">{formatEnum(profile.role)}</Badge>
            <Badge variant={profile.status === 'ACTIVE' ? 'success' : 'warning'}>
              {formatEnum(profile.status)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <DetailRow label="Full Name" value={profile.name} />
          <DetailRow label="Email Address" value={profile.email} />
          <DetailRow label="Institutional ID" value={profile.identifier} />
          <DetailRow label="Portal" value={formatEnum(profile.portalType)} />
          <DetailRow label="Member Since" value={formatDate(profile.createdAt)} />
          {profile.accessExpiresAt && (
            <DetailRow
              label="Access Expires"
              value={formatDate(profile.accessExpiresAt)}
            />
          )}
        </CardContent>
      </Card>

      {/* Editable Contact Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Contact Information</CardTitle>
          <CardDescription>
            Keep your phone number up to date for internship coordination.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="max-w-md space-y-4"
          >
            {saveMessage && (
              <Alert variant="success" title="Saved">
                {saveMessage}
              </Alert>
            )}
            {saveError && (
              <Alert variant="error" title="Update failed">
                {saveError}
              </Alert>
            )}

            <Input
              label="Phone Number"
              placeholder="+2519..."
              hint="Optional. Valid formats: +2519..., +2517..., 09..., or 07..."
              error={errors.phoneNumber?.message}
              {...register('phoneNumber')}
            />

            <div className="flex items-center gap-3">
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                disabled={!isDirty || isSubmitting}
              >
                Save Phone Number
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Role-Specific Read-Only Profile Cards */}
      {profile.studentProfile && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Academic Profile</CardTitle>
            <CardDescription>
              Student record maintained by the Department Head.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <DetailRow
              label="Student ID"
              value={profile.studentProfile.studentId}
            />
            <DetailRow
              label="Department"
              value={formatEnum(profile.studentProfile.department)}
            />
            <DetailRow
              label="Program"
              value={formatEnum(profile.studentProfile.program)}
            />
            <DetailRow label="Batch" value={profile.studentProfile.batch} />
            <DetailRow
              label="Enrollment Status"
              value={formatEnum(profile.studentProfile.enrollmentStatus)}
            />
            <DetailRow
              label="CGPA"
              value={
                profile.studentProfile.cgpa !== null
                  ? profile.studentProfile.cgpa.toFixed(2)
                  : 'Not recorded'
              }
            />
            {profile.studentProfile.gender && (
              <DetailRow
                label="Gender"
                value={formatEnum(profile.studentProfile.gender)}
              />
            )}
          </CardContent>
        </Card>
      )}

      {profile.mentorProfile && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Mentor Profile</CardTitle>
            <CardDescription>
              Academic mentorship configuration managed by the Department Head.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <DetailRow
              label="Academic Title"
              value={formatEnum(profile.mentorProfile.title)}
            />
            <DetailRow
              label="Mentorship Capacity"
              value={
                profile.mentorProfile.capacityEnabled
                  ? `Enabled (${profile.mentorProfile.maximumStudents ?? 'No'} max students)`
                  : 'Managed by Department'
              }
            />
          </CardContent>
        </Card>
      )}

      {profile.companyRepProfile && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle className="text-lg">
                Company Representative Profile
              </CardTitle>
              <CardDescription>
                Your role within your partner organization.
              </CardDescription>
            </div>
            <Link
              href="/company-rep/profile"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              View Company Profile
            </Link>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <DetailRow
              label="Company"
              value={profile.companyRepProfile.companyName ?? 'Not linked'}
            />
            <DetailRow
              label="Job Title"
              value={profile.companyRepProfile.jobTitle ?? 'Not specified'}
            />
            <DetailRow
              label="Department"
              value={profile.companyRepProfile.department ?? 'Not specified'}
            />
          </CardContent>
        </Card>
      )}

      {profile.industrySupervisorProfile && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Industry Supervisor Profile
            </CardTitle>
            <CardDescription>
              Workplace supervisor details registered by your company
              representative.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <DetailRow
              label="Company"
              value={profile.industrySupervisorProfile.companyName}
            />
            <DetailRow
              label="Technical Position"
              value={profile.industrySupervisorProfile.technicalPosition}
            />
            <DetailRow
              label="Department"
              value={profile.industrySupervisorProfile.department}
            />
            <DetailRow
              label="Corporate Email"
              value={profile.industrySupervisorProfile.corporateEmail}
            />
            <DetailRow
              label="Service Status"
              value={formatEnum(profile.industrySupervisorProfile.serviceStatus)}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
