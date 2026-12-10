'use client';

import { useState, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/feedback/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { YearPicker } from '@/components/ui/year-picker';
import { cn } from '@/lib/utils';
import {
  validateCreateOpportunityForm,
} from './opportunity-form.validation';
import type {
  CreateInternshipOpportunityFormState,
  CreateInternshipOpportunityPayload,
  CreateInternshipOpportunityFormProps,
  OpportunityFormErrors,
} from './types';

const CURRENT_YEAR = String(new Date().getFullYear());

const INITIAL_FORM: CreateInternshipOpportunityPayload = {
  title: '',
  description: '',
  internshipType: 'ACADEMIC',
  availablePositions: [],
  academicYear: CURRENT_YEAR,
  capacity: 0,
  maleCapacity: 0,
  femaleCapacity: 0,
  minimumGpa: null,
  requiredSkills: [],
  applicationDeadline: '',
  duration: '',
  location: '',
};

const INITIAL_FORM_STATE: CreateInternshipOpportunityFormState = {
  ...INITIAL_FORM,
  maleCapacity: '',
  femaleCapacity: '',
  minimumGpa: '',
};

const CITY_SUGGESTIONS = [
  'Addis Ababa',
  'Adama',
  'Bahir Dar',
  'Debre Birhan',
  'Dire Dawa',
  'Hawassa',
  'Jimma',
  'Mekelle',
];

const INTERNSHIP_TYPE_OPTIONS = [
  { value: 'ACADEMIC', label: 'Academic' },
  { value: 'PAID', label: 'Paid' },
];

export function CreateInternshipOpportunityForm({
  companyName,
  companyCity,
  cancelHref,
  onSubmit,
}: CreateInternshipOpportunityFormProps) {
  const [form, setForm] =
    useState<CreateInternshipOpportunityFormState>(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<OpportunityFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [positionInput, setPositionInput] = useState('');
  const [skillInput, setSkillInput] = useState('');

  function updateField<K extends keyof CreateInternshipOpportunityFormState>(
    field: K,
    value: CreateInternshipOpportunityFormState[K]
  ) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function updateCapacity(
    field: 'maleCapacity' | 'femaleCapacity',
    value: string
  ) {
    setForm((current) => {
      const next = { ...current, [field]: value };
      const maleCapacity = Number(next.maleCapacity);
      const femaleCapacity = Number(next.femaleCapacity);
      return {
        ...next,
        capacity:
          next.maleCapacity.trim() && next.femaleCapacity.trim()
            ? maleCapacity + femaleCapacity
            : 0,
      };
    });
    setErrors((current) => ({ ...current, [field]: undefined, capacity: undefined }));
  }

  function addListItem(field: 'availablePositions' | 'requiredSkills', value: string) {
    const item = value.trim();
    if (!item || form[field].some((existing) => existing.toLowerCase() === item.toLowerCase())) {
      return;
    }

    updateField(field, [...form[field], item]);
    if (field === 'availablePositions') setPositionInput('');
    else setSkillInput('');
  }

  function handleListInputKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
    field: 'availablePositions' | 'requiredSkills',
    value: string
  ) {
    if (event.key === 'Enter') {
      event.preventDefault();
      addListItem(field, value);
    }
  }

  async function saveOpportunity(action: 'SAVE_DRAFT' | 'PUBLISH') {
    setSubmitError(null);
    setSuccessMessage(null);

    const validationErrors = validateCreateOpportunityForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    setIsSubmitting(true);
    try {
      const maleCapacity = Number(form.maleCapacity);
      const femaleCapacity = Number(form.femaleCapacity);
      const payload: CreateInternshipOpportunityPayload = {
        title: form.title.trim(),
        description: form.description.trim(),
        internshipType: form.internshipType,
        availablePositions: form.availablePositions,
        academicYear: form.academicYear.trim(),
        maleCapacity,
        femaleCapacity,
        capacity: maleCapacity + femaleCapacity,
        minimumGpa: form.minimumGpa.trim() ? Number(form.minimumGpa) : null,
        requiredSkills: form.requiredSkills,
        applicationDeadline: form.applicationDeadline,
        duration: form.duration.trim(),
        location: form.location.trim(),
      };
      const created = await onSubmit(payload, action);
      setSuccessMessage(
        created.status === 'APPROVED'
          ? `“${created.title}” was created and approved for publication.`
          : `“${created.title}” was saved as a draft.`
      );
      setForm(INITIAL_FORM_STATE);
      setPositionInput('');
      setSkillInput('');
    } catch (error: unknown) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Unable to create the opportunity. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void saveOpportunity('PUBLISH');
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {submitError && (
        <Alert variant="error" title="Could not save opportunity">
          {submitError}
        </Alert>
      )}
      {successMessage && (
        <Alert variant="success" title="Opportunity created">
          <p>{successMessage}</p>
          <Link className="mt-2 inline-block font-medium underline" href={cancelHref}>
            {companyName ? `Return to ${companyName}` : 'Return'}
          </Link>
        </Alert>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
      >
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Basic information</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Opportunity title"
              required
              value={form.title}
              onChange={(event) => updateField('title', event.target.value)}
              error={errors.title}
            />
            <YearPicker
              label="Academic year"
              required
              value={form.academicYear}
              onChange={(year) => updateField('academicYear', year)}
              error={errors.academicYear}
            />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-foreground">
              Available positions <span className="text-muted-foreground">(Optional)</span>
            </legend>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                label="Add a position"
                placeholder="e.g. Frontend Developer"
                value={positionInput}
                onChange={(event) => setPositionInput(event.target.value)}
                onKeyDown={(event) =>
                  handleListInputKeyDown(event, 'availablePositions', positionInput)
                }
              />
              <Button
                type="button"
                className="sm:mt-7"
                variant="outline"
                onClick={() => addListItem('availablePositions', positionInput)}
              >
                Add position
              </Button>
            </div>
            {form.availablePositions.length > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label="Available positions">
                {form.availablePositions.map((position, index) => (
                  <li
                    key={`${position}-${index}`}
                    className="flex items-center gap-2 rounded-full border border-border px-3 py-1 text-sm"
                  >
                    <span>{position}</span>
                    <button
                      type="button"
                      className="text-muted-foreground hover:text-foreground"
                      aria-label={`Remove ${position}`}
                      onClick={() =>
                        updateField(
                          'availablePositions',
                          form.availablePositions.filter((_, itemIndex) => itemIndex !== index)
                        )
                      }
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>
        </section>

        <section className="space-y-4 border-t border-border pt-5">
          <h2 className="text-lg font-semibold text-foreground">Internship details</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Select
              label="Internship type"
              options={INTERNSHIP_TYPE_OPTIONS}
              value={form.internshipType}
              onChange={(event) =>
                updateField(
                  'internshipType',
                  event.target.value === 'PAID' ? 'PAID' : 'ACADEMIC'
                )
              }
            />
            <Input
              label="Internship duration"
              required
              placeholder="e.g. 12 weeks"
              value={form.duration}
              onChange={(event) => updateField('duration', event.target.value)}
              error={errors.duration}
            />
            <div>
              <Input
                label="Internship location"
                required
                list="internship-location-suggestions"
                placeholder="Start typing a city"
                value={form.location}
                onChange={(event) => updateField('location', event.target.value)}
                error={errors.location}
              />
              <datalist id="internship-location-suggestions">
                {Array.from(
                  new Set([companyCity, ...CITY_SUGGESTIONS].filter(
                    (city): city is string => Boolean(city)
                  ))
                ).map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
            </div>
          </div>
        </section>

        <section className="space-y-4 border-t border-border pt-5">
          <h2 className="text-lg font-semibold text-foreground">Student capacity</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Male capacity"
              type="number"
              min="0"
              step="1"
              required
              value={form.maleCapacity}
              onChange={(event) => updateCapacity('maleCapacity', event.target.value)}
              error={errors.maleCapacity}
            />
            <Input
              label="Female capacity"
              type="number"
              min="0"
              step="1"
              required
              value={form.femaleCapacity}
              onChange={(event) => updateCapacity('femaleCapacity', event.target.value)}
              error={errors.femaleCapacity}
            />
          </div>
          <div className="rounded-md border border-border bg-muted/30 p-3">
            <p className="text-sm font-medium text-foreground">Total capacity</p>
            <p className="mt-1 text-lg font-semibold text-foreground">
              {form.capacity} students
            </p>
          </div>
          {errors.capacity && <p className="text-xs text-destructive">{errors.capacity}</p>}
        </section>

        <section className="space-y-4 border-t border-border pt-5">
          <h2 className="text-lg font-semibold text-foreground">Application criteria</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Minimum GPA (Optional)"
              type="number"
              min="0"
              max="4"
              step="0.01"
              placeholder="e.g. 3.5"
              value={form.minimumGpa}
              hint="Leave blank if there is no minimum GPA requirement."
              onChange={(event) => updateField('minimumGpa', event.target.value)}
              error={errors.minimumGpa}
            />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-foreground">
              Required skills <span className="text-muted-foreground">(Optional)</span>
            </legend>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                label="Add a skill"
                placeholder="e.g. React"
                value={skillInput}
                onChange={(event) => setSkillInput(event.target.value)}
                onKeyDown={(event) =>
                  handleListInputKeyDown(event, 'requiredSkills', skillInput)
                }
              />
              <Button
                type="button"
                className="sm:mt-7"
                variant="outline"
                onClick={() => addListItem('requiredSkills', skillInput)}
              >
                Add skill
              </Button>
            </div>
            {form.requiredSkills.length > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label="Required skills">
                {form.requiredSkills.map((skill, index) => (
                  <li
                    key={`${skill}-${index}`}
                    className="flex items-center gap-2 rounded-full border border-border px-3 py-1 text-sm"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      className="text-muted-foreground hover:text-foreground"
                      aria-label={`Remove ${skill}`}
                      onClick={() =>
                        updateField(
                          'requiredSkills',
                          form.requiredSkills.filter((_, itemIndex) => itemIndex !== index)
                        )
                      }
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>
        </section>

        <section className="space-y-4 border-t border-border pt-5">
          <h2 className="text-lg font-semibold text-foreground">Application information</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Application deadline"
              type="date"
              required
              value={form.applicationDeadline}
              onChange={(event) => updateField('applicationDeadline', event.target.value)}
              error={errors.applicationDeadline}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="opportunity-description" className="text-sm font-medium text-foreground">
              Description<span className="ml-1 text-destructive">*</span>
            </label>
            <textarea
              id="opportunity-description"
              required
              rows={5}
              value={form.description}
              onChange={(event) => updateField('description', event.target.value)}
              className={cn(
                'w-full rounded-md border border-border bg-background px-3 py-2',
                'text-sm text-foreground placeholder:text-muted-foreground',
                'focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent',
                errors.description && 'border-destructive focus:ring-destructive'
              )}
            />
            {errors.description && (
              <p className="text-xs text-destructive">{errors.description}</p>
            )}
          </div>
        </section>

        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
          <Link
            className="inline-flex h-10 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground hover:bg-accent"
            href={cancelHref}
          >
            Cancel
          </Link>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => void saveOpportunity('SAVE_DRAFT')}
          >
            Save draft
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Publish
          </Button>
        </div>
      </form>
    </div>
  );
}
