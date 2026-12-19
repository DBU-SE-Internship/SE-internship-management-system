'use client';

import React, { useState } from 'react';
import type {
  StakeholderType,
  RegistrationStep,
  RegistrationSuccessPayload,
} from '../types/department-head.types';
import { StakeholderTypeSelector } from './StakeholderTypeSelector';
import { StudentRegistrationForm } from './StudentRegistrationForm';
import { MentorRegistrationForm } from './MentorRegistrationForm';
import { CompanyRegistrationForm } from './CompanyRegistrationForm';
import { RegistrationSuccessCard } from './RegistrationSuccessCard';
import { Button } from '@/components/ui/button';

const STEP_LABELS: Record<RegistrationStep, string> = {
  SELECT_TYPE: 'Select Type',
  FILL_FORM:   'Enter Details',
  SUCCESS:     'Confirmation',
};

const STAKEHOLDER_LABELS: Record<StakeholderType, string> = {
  STUDENT: 'Student',
  MENTOR:  'Academic Mentor',
  COMPANY: 'Company',
};

export function StakeholderRegistrationForm() {
  const [step, setStep] = useState<RegistrationStep>('SELECT_TYPE');
  const [selectedType, setSelectedType] = useState<StakeholderType | null>(null);
  const [successPayload, setSuccessPayload] = useState<RegistrationSuccessPayload | null>(null);

  function handleSuccess(payload: RegistrationSuccessPayload) {
    setSuccessPayload(payload);
    setStep('SUCCESS');
  }

  function handleRegisterAnother() {
    setStep('SELECT_TYPE');
    setSelectedType(null);
    setSuccessPayload(null);
  }

  const steps: RegistrationStep[] = ['SELECT_TYPE', 'FILL_FORM', 'SUCCESS'];
  const currentStepIndex = steps.indexOf(step);

  return (
    <div className="flex flex-col gap-6">

      {/* ── Stepper ── */}
      <nav aria-label="Registration steps">
        <ol className="flex items-center gap-0">
          {steps.map((s, i) => {
            const isComplete = currentStepIndex > i;
            const isActive   = currentStepIndex === i;
            return (
              <li key={s} className="flex items-center">
                <div className="flex items-center gap-2">
                  {/* Circle */}
                  <span
                    className={[
                      'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors',
                      isComplete
                        ? 'bg-primary text-white'
                        : isActive
                          ? 'border-2 border-primary bg-white text-primary'
                          : 'border-2 border-border bg-white text-muted-foreground',
                    ].join(' ')}
                    aria-current={isActive ? 'step' : undefined}
                  >
                    {isComplete ? '✓' : i + 1}
                  </span>
                  {/* Label */}
                  <span
                    className={[
                      'hidden text-sm sm:block',
                      isActive   ? 'font-semibold text-foreground'   : '',
                      isComplete ? 'font-medium text-primary'        : '',
                      !isActive && !isComplete ? 'text-muted-foreground' : '',
                    ].join(' ')}
                  >
                    {STEP_LABELS[s]}
                  </span>
                </div>
                {/* Connector line */}
                {i < steps.length - 1 && (
                  <span
                    className={[
                      'mx-3 h-px w-8 transition-colors',
                      currentStepIndex > i ? 'bg-primary' : 'bg-border',
                    ].join(' ')}
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* ── Step 1: Select Type ── */}
      {step === 'SELECT_TYPE' && (
        <div className="flex flex-col gap-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Select Stakeholder Type
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose the type of stakeholder to register. The correct form will appear in the next step.
            </p>
          </div>

          <StakeholderTypeSelector selected={selectedType} onChange={setSelectedType} />

          <div className="flex justify-end">
            <Button
              variant="primary"
              disabled={!selectedType}
              onClick={() => { if (selectedType) setStep('FILL_FORM'); }}
            >
              Continue with {selectedType ? STAKEHOLDER_LABELS[selectedType] : '…'} →
            </Button>
          </div>
        </div>
      )}

      {/* ── Step 2: Fill Form ── */}
      {step === 'FILL_FORM' && selectedType && (
        <div className="flex flex-col gap-5">
          {/* Back + type pill */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setStep('SELECT_TYPE')}
              className="flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Back to type selection"
            >
              ← Back
            </button>
            <span className="rounded-full bg-primary-light px-3 py-0.5 text-xs font-medium text-primary">
              {STAKEHOLDER_LABELS[selectedType]}
            </span>
          </div>

          {selectedType === 'STUDENT' && <StudentRegistrationForm onSuccess={handleSuccess} />}
          {selectedType === 'MENTOR'  && <MentorRegistrationForm  onSuccess={handleSuccess} />}
          {selectedType === 'COMPANY' && <CompanyRegistrationForm onSuccess={handleSuccess} />}
        </div>
      )}

      {/* ── Step 3: Success ── */}
      {step === 'SUCCESS' && successPayload && (
        <RegistrationSuccessCard
          payload={successPayload}
          onRegisterAnother={handleRegisterAnother}
        />
      )}
    </div>
  );
}
