'use client';

import { Alert } from '@/components/feedback/alert';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { CreateInternshipOpportunityForm } from '@/components/createopportinuty/CreateInternshipOpportunityForm';
import { Button } from '@/components/ui/button';
import { createCompanyOpportunity } from '@/lib/company-opportunity.api';
import { useManagedCompany } from '../hooks/useCompanyManagement';
import { DepartmentHeadBackLink } from './DepartmentHeadBackLink';

interface CreateInternshipOpportunityPageProps {
  companyId: string;
}

export function CreateInternshipOpportunityPage({
  companyId,
}: CreateInternshipOpportunityPageProps) {
  const { company, isLoading, errorMessage, refresh } = useManagedCompany(companyId);
  const cancelHref = company
    ? `/department-head/companies/${encodeURIComponent(company.id)}`
    : '/department-head/companies';

  if (isLoading) {
    return <PageLoader message="Loading selected company..." />;
  }

  return (
    <div className="space-y-6">
      <header>
        <DepartmentHeadBackLink
          href={cancelHref}
          label={company?.name ?? 'companies'}
        />
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Create internship opportunity
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {company
            ? `Create an opportunity under ${company.name}.`
            : `Selected company: ${companyId}. Company details could not be loaded.`}
        </p>
      </header>

      {errorMessage ? (
        <Alert variant="error" title="Company details are unavailable">
          <p>{errorMessage}</p>
          <Button className="mt-3" size="sm" variant="outline" onClick={refresh}>
            Retry
          </Button>
        </Alert>
      ) : company ? (
        <CreateInternshipOpportunityForm
          companyName={company.name}
          companyCity={company.city}
          cancelHref={cancelHref}
          onSubmit={(payload, action) =>
            createCompanyOpportunity(company.id, payload, action)
          }
        />
      ) : null}
    </div>
  );
}
