'use client';

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { formatDate, formatEnum } from '@/lib/utils';
import {
  certificationFormSchema,
  prerequisiteCourseFormSchema,
  technicalSkillFormSchema,
  type CertificationFormValues,
  type PrerequisiteCourseFormValues,
  type TechnicalSkillFormValues,
} from '../schemas/criteria.schema';
import type {
  AddCertificationPayload,
  AddPrerequisiteCoursePayload,
  AddTechnicalSkillPayload,
  CapacitySelectionCriteriaDetail,
  CriteriaRequirementType,
  UpdateCertificationPayload,
  UpdatePrerequisiteCoursePayload,
  UpdateTechnicalSkillPayload,
} from '../types/criteria.types';

interface QualificationsCriteriaSectionProps {
  criteria: CapacitySelectionCriteriaDetail;
  isSaving: boolean;
  onAddSkill: (
    payload: AddTechnicalSkillPayload
  ) => Promise<CapacitySelectionCriteriaDetail>;
  onUpdateSkill: (
    skillId: string,
    payload: UpdateTechnicalSkillPayload
  ) => Promise<CapacitySelectionCriteriaDetail>;
  onRemoveSkill: (skillId: string) => Promise<CapacitySelectionCriteriaDetail>;
  onAddCertification: (
    payload: AddCertificationPayload
  ) => Promise<CapacitySelectionCriteriaDetail>;
  onUpdateCertification: (
    certificationId: string,
    payload: UpdateCertificationPayload
  ) => Promise<CapacitySelectionCriteriaDetail>;
  onRemoveCertification: (
    certificationId: string
  ) => Promise<CapacitySelectionCriteriaDetail>;
  onAddCourse: (
    payload: AddPrerequisiteCoursePayload
  ) => Promise<CapacitySelectionCriteriaDetail>;
  onUpdateCourse: (
    courseId: string,
    payload: UpdatePrerequisiteCoursePayload
  ) => Promise<CapacitySelectionCriteriaDetail>;
  onRemoveCourse: (courseId: string) => Promise<CapacitySelectionCriteriaDetail>;
}

const REQUIREMENT_OPTIONS = [
  { value: 'MANDATORY', label: 'Mandatory' },
  { value: 'PREFERRED', label: 'Preferred' },
];

const SKILL_CATEGORY_OPTIONS = [
  { value: 'Programming Language', label: 'Programming Language' },
  { value: 'Framework / Library', label: 'Framework / Library' },
  { value: 'Development Tool', label: 'Development Tool' },
  { value: 'Platform / Cloud', label: 'Platform / Cloud' },
  { value: 'Database / Storage', label: 'Database / Storage' },
];

function requirementBadgeVariant(type: CriteriaRequirementType) {
  return type === 'MANDATORY' ? 'primary' : 'secondary';
}

function nextRequirementType(
  current: CriteriaRequirementType
): CriteriaRequirementType {
  return current === 'MANDATORY' ? 'PREFERRED' : 'MANDATORY';
}

export function QualificationsCriteriaSection({
  criteria,
  isSaving,
  onAddSkill,
  onUpdateSkill,
  onRemoveSkill,
  onAddCertification,
  onUpdateCertification,
  onRemoveCertification,
  onAddCourse,
  onUpdateCourse,
  onRemoveCourse,
}: QualificationsCriteriaSectionProps) {
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const skillForm = useForm<TechnicalSkillFormValues>({
    resolver: zodResolver(technicalSkillFormSchema),
    defaultValues: { skillName: '', category: '', requirementType: 'MANDATORY' },
  });

  const certForm = useForm<CertificationFormValues>({
    resolver: zodResolver(certificationFormSchema),
    defaultValues: {
      certificationName: '',
      issuingOrganization: '',
      requirementType: 'PREFERRED',
    },
  });

  const courseForm = useForm<PrerequisiteCourseFormValues>({
    resolver: zodResolver(prerequisiteCourseFormSchema),
    defaultValues: { courseCode: '', courseName: '', requirementType: 'MANDATORY' },
  });

  async function runAction(
    fn: () => Promise<CapacitySelectionCriteriaDetail>,
    successMsg: string
  ) {
    setActionError(null);
    setActionSuccess(null);
    try {
      await fn();
      setActionSuccess(successMsg);
    } catch (error: unknown) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update qualification criteria.'
      );
    }
  }

  return (
    <div className="space-y-6">
      {actionError && (
        <Alert variant="error" title="Qualification criteria update failed">
          {actionError}
        </Alert>
      )}
      {actionSuccess && (
        <Alert variant="success" title="Qualification criteria updated">
          {actionSuccess}
        </Alert>
      )}

      {/* Technical Skills (#387) */}
      <section
        aria-labelledby="technical-skills-heading"
        className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
      >
        <div>
          <h2
            id="technical-skills-heading"
            className="text-lg font-semibold text-foreground"
          >
            Technical skills & competencies
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Specify programming languages, frameworks, tools, or platforms as mandatory
            or preferred.
          </p>
        </div>

        {criteria.isEditable && (
          <form
            onSubmit={skillForm.handleSubmit(async (values) => {
              await runAction(
                () =>
                  onAddSkill({
                    skillName: values.skillName,
                    category: values.category || null,
                    requirementType: values.requirementType,
                  }),
                `Added skill "${values.skillName}".`
              );
              skillForm.reset({
                skillName: '',
                category: '',
                requirementType: values.requirementType,
              });
            })}
            noValidate
            className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_200px_160px_auto]"
          >
            <Input
              label="Skill / technology"
              placeholder="e.g. TypeScript, React, Docker"
              required
              disabled={isSaving}
              error={skillForm.formState.errors.skillName?.message}
              {...skillForm.register('skillName')}
            />
            <Select
              label="Category (optional)"
              placeholder="Select category"
              options={SKILL_CATEGORY_OPTIONS}
              disabled={isSaving}
              {...skillForm.register('category')}
            />
            <Select
              label="Classification"
              options={REQUIREMENT_OPTIONS}
              disabled={isSaving}
              {...skillForm.register('requirementType')}
            />
            <Button type="submit" isLoading={isSaving}>
              Add skill
            </Button>
          </form>
        )}

        {criteria.technicalSkills.length === 0 ? (
          <EmptyState
            title="No technical skills listed"
            description="Add technical competencies expected from internship applicants."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Skill</th>
                  <th scope="col" className="px-4 py-3 font-medium">Category</th>
                  <th scope="col" className="px-4 py-3 font-medium">Requirement</th>
                  {criteria.isEditable && (
                    <th scope="col" className="px-4 py-3 font-medium">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {criteria.technicalSkills.map((skill) => (
                  <tr key={skill.id} className="align-middle">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {skill.skillName}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {skill.category || 'Not specified'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={requirementBadgeVariant(skill.requirementType)}>
                        {formatEnum(skill.requirementType)}
                      </Badge>
                    </td>
                    {criteria.isEditable && (
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isSaving}
                            onClick={() =>
                              void runAction(
                                () =>
                                  onUpdateSkill(skill.id, {
                                    requirementType: nextRequirementType(
                                      skill.requirementType
                                    ),
                                  }),
                                `Updated "${skill.skillName}" classification.`
                              )
                            }
                          >
                            Mark {skill.requirementType === 'MANDATORY' ? 'preferred' : 'mandatory'}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={isSaving}
                            onClick={() =>
                              void runAction(
                                () => onRemoveSkill(skill.id),
                                `Removed skill "${skill.skillName}".`
                              )
                            }
                          >
                            Remove
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Certifications (#387) */}
      <section
        aria-labelledby="certifications-heading"
        className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
      >
        <div>
          <h2
            id="certifications-heading"
            className="text-lg font-semibold text-foreground"
          >
            Certifications
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            List required or preferred professional certifications relevant to this
            placement.
          </p>
        </div>

        {criteria.isEditable && (
          <form
            onSubmit={certForm.handleSubmit(async (values) => {
              await runAction(
                () =>
                  onAddCertification({
                    certificationName: values.certificationName,
                    issuingOrganization: values.issuingOrganization || null,
                    requirementType: values.requirementType,
                  }),
                `Added certification "${values.certificationName}".`
              );
              certForm.reset({
                certificationName: '',
                issuingOrganization: '',
                requirementType: values.requirementType,
              });
            })}
            noValidate
            className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_220px_160px_auto]"
          >
            <Input
              label="Certification name"
              placeholder="e.g. AWS Cloud Practitioner"
              required
              disabled={isSaving}
              error={certForm.formState.errors.certificationName?.message}
              {...certForm.register('certificationName')}
            />
            <Input
              label="Issuing body (optional)"
              placeholder="e.g. AWS, Cisco, Meta"
              disabled={isSaving}
              error={certForm.formState.errors.issuingOrganization?.message}
              {...certForm.register('issuingOrganization')}
            />
            <Select
              label="Classification"
              options={REQUIREMENT_OPTIONS}
              disabled={isSaving}
              {...certForm.register('requirementType')}
            />
            <Button type="submit" isLoading={isSaving}>
              Add certification
            </Button>
          </form>
        )}

        {criteria.certifications.length === 0 ? (
          <EmptyState
            title="No certifications listed"
            description="Add optional or required certifications for applicants."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Certification</th>
                  <th scope="col" className="px-4 py-3 font-medium">Issuing organization</th>
                  <th scope="col" className="px-4 py-3 font-medium">Requirement</th>
                  {criteria.isEditable && (
                    <th scope="col" className="px-4 py-3 font-medium">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {criteria.certifications.map((cert) => (
                  <tr key={cert.id} className="align-middle">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {cert.certificationName}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {cert.issuingOrganization || 'Not specified'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={requirementBadgeVariant(cert.requirementType)}>
                        {formatEnum(cert.requirementType)}
                      </Badge>
                    </td>
                    {criteria.isEditable && (
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isSaving}
                            onClick={() =>
                              void runAction(
                                () =>
                                  onUpdateCertification(cert.id, {
                                    requirementType: nextRequirementType(
                                      cert.requirementType
                                    ),
                                  }),
                                `Updated "${cert.certificationName}" classification.`
                              )
                            }
                          >
                            Mark {cert.requirementType === 'MANDATORY' ? 'preferred' : 'mandatory'}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={isSaving}
                            onClick={() =>
                              void runAction(
                                () => onRemoveCertification(cert.id),
                                `Removed certification "${cert.certificationName}".`
                              )
                            }
                          >
                            Remove
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Prerequisite Courses (#387) */}
      <section
        aria-labelledby="prerequisite-courses-heading"
        className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6"
      >
        <div>
          <h2
            id="prerequisite-courses-heading"
            className="text-lg font-semibold text-foreground"
          >
            Prerequisite courses
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Define academic courses applicants should have completed prior to the
            internship.
          </p>
        </div>

        {criteria.isEditable && (
          <form
            onSubmit={courseForm.handleSubmit(async (values) => {
              await runAction(
                () =>
                  onAddCourse({
                    courseCode: values.courseCode || null,
                    courseName: values.courseName,
                    requirementType: values.requirementType,
                  }),
                `Added course "${values.courseName}".`
              );
              courseForm.reset({
                courseCode: '',
                courseName: '',
                requirementType: values.requirementType,
              });
            })}
            noValidate
            className="grid items-end gap-4 sm:grid-cols-[150px_minmax(0,1fr)_160px_auto]"
          >
            <Input
              label="Code (optional)"
              placeholder="e.g. SE-301"
              disabled={isSaving}
              error={courseForm.formState.errors.courseCode?.message}
              {...courseForm.register('courseCode')}
            />
            <Input
              label="Course name"
              placeholder="e.g. Software Engineering I"
              required
              disabled={isSaving}
              error={courseForm.formState.errors.courseName?.message}
              {...courseForm.register('courseName')}
            />
            <Select
              label="Classification"
              options={REQUIREMENT_OPTIONS}
              disabled={isSaving}
              {...courseForm.register('requirementType')}
            />
            <Button type="submit" isLoading={isSaving}>
              Add course
            </Button>
          </form>
        )}

        {criteria.prerequisiteCourses.length === 0 ? (
          <EmptyState
            title="No prerequisite courses listed"
            description="Add prerequisite courses expected before internship placement."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Course code</th>
                  <th scope="col" className="px-4 py-3 font-medium">Course name</th>
                  <th scope="col" className="px-4 py-3 font-medium">Requirement</th>
                  {criteria.isEditable && (
                    <th scope="col" className="px-4 py-3 font-medium">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {criteria.prerequisiteCourses.map((course) => (
                  <tr key={course.id} className="align-middle">
                    <td className="px-4 py-3 text-muted-foreground">
                      {course.courseCode || 'Not specified'}
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">
                      {course.courseName}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={requirementBadgeVariant(course.requirementType)}>
                        {formatEnum(course.requirementType)}
                      </Badge>
                    </td>
                    {criteria.isEditable && (
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isSaving}
                            onClick={() =>
                              void runAction(
                                () =>
                                  onUpdateCourse(course.id, {
                                    requirementType: nextRequirementType(
                                      course.requirementType
                                    ),
                                  }),
                                `Updated "${course.courseName}" classification.`
                              )
                            }
                          >
                            Mark {course.requirementType === 'MANDATORY' ? 'preferred' : 'mandatory'}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={isSaving}
                            onClick={() =>
                              void runAction(
                                () => onRemoveCourse(course.id),
                                `Removed course "${course.courseName}".`
                              )
                            }
                          >
                            Remove
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Criteria History Table */}
      {criteria.histories.length > 0 && (
        <section
          aria-labelledby="criteria-history-heading"
          className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6"
        >
          <div>
            <h2
              id="criteria-history-heading"
              className="text-lg font-semibold text-foreground"
            >
              Selection criteria change history
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Audit trail of criteria changes and snapshots preserved across announcement
              revisions.
            </p>
          </div>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Section</th>
                  <th scope="col" className="px-4 py-3 font-medium">Action</th>
                  <th scope="col" className="px-4 py-3 font-medium">Summary</th>
                  <th scope="col" className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {criteria.histories.map((entry) => (
                  <tr key={entry.id} className="align-middle">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {formatEnum(entry.section)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{formatEnum(entry.action)}</Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{entry.summary}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDate(entry.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
