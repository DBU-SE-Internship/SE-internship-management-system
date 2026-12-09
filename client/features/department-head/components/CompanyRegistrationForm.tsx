'use client';

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import type { RegistrationSuccessPayload } from '../types/department-head.types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/feedback/alert';
import { IndustrySectorCombobox } from './IndustrySectorCombobox';
import { PhoneNumberInput } from './PhoneNumberInput';
import {
  InlineRegistrationBanner,
  RegisterMoreToggle,
} from './BulkRegistrationControls';
import { provisionCompany } from '../api/department-head.api';
import {
  registerCompanySchema,
  type CompanyFormValues,
} from '../schemas/registration.schema';

interface CompanyRegistrationFormProps {
  onSuccess: (payload: RegistrationSuccessPayload) => void;
}

export function CompanyRegistrationForm({ onSuccess }: CompanyRegistrationFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [registerMore, setRegisterMore] = useState(false);
  const [lastCreated, setLastCreated] = useState<RegistrationSuccessPayload | null>(null);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<CompanyFormValues>({
    resolver: zodResolver(registerCompanySchema),
    defaultValues: {
      companyName: '',
      industrySector: '',
      tinNumber: '',
      city: '',
      region: '',
      specificAddress: '',
      website: '',
      companyEmail: '',
      mouReferenceNumber: '',
      repFirstName: '',
      repMiddleName: '',
      repLastName: '',
      repEmail: '',
      repPhoneNumber: '',
      repJobTitle: '',
      repDepartment: '',
    },
  });

  async function onSubmit(values: CompanyFormValues) {
    setServerError(null);
    try {
      const result = await provisionCompany({
        companyName: values.companyName,
        industrySector: values.industrySector,
        tinNumber: values.tinNumber.toUpperCase(),
        city: values.city,
        region: values.region,
        specificAddress: values.specificAddress,
        website: values.website || undefined,
        companyEmail: values.companyEmail ? values.companyEmail.toLowerCase() : undefined,
        mouReferenceNumber: values.mouReferenceNumber || undefined,
        repFirstName: values.repFirstName,
        repMiddleName: values.repMiddleName,
        repLastName: values.repLastName,
        repEmail: values.repEmail.toLowerCase(),
        repPhoneNumber: values.repPhoneNumber || undefined,
        repJobTitle: values.repJobTitle || undefined,
        repDepartment: values.repDepartment || undefined,
      });
      const payload: RegistrationSuccessPayload = { stakeholderType: 'COMPANY', result };
      if (registerMore) {
        setLastCreated(payload);
        reset({
          companyName: '',
          industrySector: values.industrySector,
          tinNumber: '',
          city: values.city,
          region: values.region,
          specificAddress: '',
          website: '',
          companyEmail: '',
          mouReferenceNumber: '',
          repFirstName: '',
          repMiddleName: '',
          repLastName: '',
          repEmail: '',
          repPhoneNumber: '',
          repJobTitle: '',
          repDepartment: '',
        });
        setFocus('companyName');
      } else {
        onSuccess(payload);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Registration failed. Please try again.';
      setServerError(message);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <div>
        <h2 className="text-base font-semibold text-foreground">Company Registration</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter the company and representative information. Fields marked with{' '}
          <span className="text-destructive">*</span> are required.
        </p>
      </div>

      {lastCreated && (
        <InlineRegistrationBanner
          payload={lastCreated}
          onDismiss={() => setLastCreated(null)}
        />
      )}

      {serverError && (
        <Alert variant="error" title="Registration failed">
          {serverError}
        </Alert>
      )}

      {/* Company Details */}
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
          Company Information
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Company Name"
            placeholder="Ethio Telecom"
            required
            error={errors.companyName?.message}
            {...register('companyName')}
          />
          <Controller
            control={control}
            name="industrySector"
            render={({ field }) => (
              <IndustrySectorCombobox
                label="Industry Sector"
                required
                value={field.value}
                onChange={field.onChange}
                error={errors.industrySector?.message}
              />
            )}
          />
          <Input
            label="TIN / Business Reg. Number"
            placeholder="ET-TIN-00987654"
            required
            error={errors.tinNumber?.message}
            {...register('tinNumber')}
          />
          <Input
            label="Company Email"
            type="email"
            placeholder="info@company.com (optional)"
            error={errors.companyEmail?.message}
            {...register('companyEmail')}
          />
          <Input
            label="City"
            placeholder="Addis Ababa"
            required
            error={errors.city?.message}
            {...register('city')}
          />
          <Input
            label="Region"
            placeholder="Addis Ababa"
            required
            error={errors.region?.message}
            {...register('region')}
          />
          <Input
            label="Specific Address"
            placeholder="Bole Sub-City, Woreda 03"
            required
            error={errors.specificAddress?.message}
            {...register('specificAddress')}
          />
          <Input
            label="Website"
            type="url"
            placeholder="https://company.com (optional)"
            error={errors.website?.message}
            {...register('website')}
          />
          <Input
            label="MoU Reference Number"
            placeholder="e.g. DBU-SE-MOU-2026-01 (optional)"
            error={errors.mouReferenceNumber?.message}
            {...register('mouReferenceNumber')}
          />
        </div>
      </div>

      {/* Representative Details */}
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
          Company Representative
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="First Name"
            placeholder="Tigist"
            required
            error={errors.repFirstName?.message}
            {...register('repFirstName')}
          />
          <Input
            label="Middle Name"
            placeholder="Bekele"
            required
            error={errors.repMiddleName?.message}
            {...register('repMiddleName')}
          />
          <Input
            label="Last Name"
            placeholder="Haile"
            required
            error={errors.repLastName?.message}
            {...register('repLastName')}
          />
          <Input
            label="Email Address"
            type="email"
            placeholder="rep@company.com"
            required
            error={errors.repEmail?.message}
            {...register('repEmail')}
          />
          <PhoneNumberInput
            placeholder="+2519..."
            error={errors.repPhoneNumber?.message}
            {...register('repPhoneNumber')}
          />
          <Input
            label="Job Title"
            placeholder="e.g. HR Manager (optional)"
            error={errors.repJobTitle?.message}
            {...register('repJobTitle')}
          />
          <Input
            label="Department / Unit"
            placeholder="e.g. Software Engineering (optional)"
            error={errors.repDepartment?.message}
            {...register('repDepartment')}
          />
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <RegisterMoreToggle
          checked={registerMore}
          onChange={setRegisterMore}
          description="Keep industry sector, city, and region for the next company"
        />
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          Register Company
        </Button>
      </div>
    </form>
  );
}
