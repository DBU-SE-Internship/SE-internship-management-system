'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
  ALLOWED_FILE_ACCEPT,
  validateSelectedFile,
} from '@/lib/file-validation';
import {
  createSupervisorTask,
  fetchSupervisorProjects,
  getSupervisorErrorMessage,
  uploadSupervisorTaskDocument,
} from '../api/supervisor.api';
import {
  SUPERVISOR_INPUT_LIMITS,
  validateIsoDateField,
} from '../constants/supervisor-input-limits';
import { useAssignedStudents } from '../hooks/useAssignedStudents';
import type {
  AssignedStudentListItem,
  CreateTaskPayload,
  SupervisorProject,
  SupervisorTaskType,
  TaskAssignmentScope,
  UpdateTaskPayload,
  UploadedAttachment,
} from '../types/supervisor.types';

const CUSTOM_PROJECT_OPTION = '__custom__';

interface TaskFormBaseProps {
  isSubmitting: boolean;
  serverError: string | null;
  projects?: SupervisorProject[];
  onCancel?: () => void;
}

interface CreateTaskFormProps extends TaskFormBaseProps {
  mode: 'create';
  students: AssignedStudentListItem[];
  defaultStudentId?: string;
  onSubmit: (payload: CreateTaskPayload) => Promise<void>;
}

interface EditTaskFormProps extends TaskFormBaseProps {
  mode: 'edit';
  studentLabel: string;
  initialValues: {
    taskType: SupervisorTaskType;
    projectName: string | null;
    title: string;
    instructions: string;
    dueDate: string | null;
    attachmentName: string | null;
    attachmentUrl: string | null;
    attachmentMimeType: string | null;
    attachmentSizeBytes: number | null;
  };
  onSubmit: (payload: UpdateTaskPayload) => Promise<void>;
}

type TaskFormProps = CreateTaskFormProps | EditTaskFormProps;

interface FormFieldErrors {
  studentId?: string;
  projectName?: string;
  title?: string;
  instructions?: string;
  dueDate?: string;
  attachment?: string;
}

const MAX_ATTACHMENT_BYTES = SUPERVISOR_INPUT_LIMITS.taskAttachmentMaxBytes;

function toDateInputValue(isoDate: string | null | undefined): string {
  if (!isoDate) return '';
  return isoDate.slice(0, 10);
}

function toIsoEndOfDay(dateValue: string): string | null {
  if (!dateValue.trim()) return null;
  return new Date(`${dateValue.trim()}T23:59:00.000Z`).toISOString();
}

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function resolveInitialProjectSelection(
  initialProjectName: string | null | undefined,
  projects: SupervisorProject[]
): { selection: string; customValue: string } {
  if (!initialProjectName) {
    return { selection: '', customValue: '' };
  }
  const existsInList = projects.some((p) => p.title === initialProjectName);
  if (existsInList) {
    return { selection: initialProjectName, customValue: '' };
  }
  return { selection: CUSTOM_PROJECT_OPTION, customValue: initialProjectName };
}

export function TaskForm(props: TaskFormProps) {
  const { mode, isSubmitting, serverError, projects = [], onCancel } = props;

  // Unified form radio: mark item as Project vs Task
  const [taskType, setTaskType] = useState<SupervisorTaskType>(
    mode === 'edit' ? props.initialValues.taskType : 'TASK'
  );

  const [assignmentScope, setAssignmentScope] = useState<TaskAssignmentScope>(
    'SPECIFIC_STUDENT'
  );
  const [studentId, setStudentId] = useState(
    mode === 'create' ? props.defaultStudentId ?? '' : ''
  );

  const initialProjectState =
    mode === 'edit'
      ? resolveInitialProjectSelection(props.initialValues.projectName, projects)
      : { selection: '', customValue: '' };

  const [selectedProjectOption, setSelectedProjectOption] = useState(
    initialProjectState.selection
  );
  const [customProjectName, setCustomProjectName] = useState(
    initialProjectState.customValue
  );

  const [title, setTitle] = useState(
    mode === 'edit' ? props.initialValues.title : ''
  );
  const [instructions, setInstructions] = useState(
    mode === 'edit' ? props.initialValues.instructions : ''
  );
  const [dueDate, setDueDate] = useState(
    mode === 'edit' ? toDateInputValue(props.initialValues.dueDate) : ''
  );

  const [attachment, setAttachment] = useState<Omit<UploadedAttachment, 'id'> | null>(
    mode === 'edit' &&
      props.initialValues.attachmentName &&
      props.initialValues.attachmentUrl
      ? {
          attachmentName: props.initialValues.attachmentName,
          attachmentUrl: props.initialValues.attachmentUrl,
          attachmentMimeType:
            props.initialValues.attachmentMimeType ?? 'application/octet-stream',
          attachmentSizeBytes: props.initialValues.attachmentSizeBytes ?? 0,
        }
      : null
  );
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({});

  function getResolvedProjectName(): string | null {
    if (taskType === 'PROJECT') {
      return title.trim() || null;
    }
    if (selectedProjectOption === CUSTOM_PROJECT_OPTION) {
      return customProjectName.trim() || null;
    }
    return selectedProjectOption.trim() || null;
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const validationError = validateSelectedFile(file, MAX_ATTACHMENT_BYTES);
    if (validationError) {
      setFieldErrors((prev) => ({
        ...prev,
        attachment: validationError,
      }));
      e.target.value = '';
      return;
    }

    setFieldErrors((prev) => ({ ...prev, attachment: undefined }));
    setIsUploadingDoc(true);
    try {
      const uploaded = await uploadSupervisorTaskDocument(file);
      setAttachment({
        attachmentName: uploaded.attachmentName,
        attachmentUrl: uploaded.attachmentUrl,
        attachmentMimeType: uploaded.attachmentMimeType,
        attachmentSizeBytes: uploaded.attachmentSizeBytes,
      });
    } catch (err) {
      setFieldErrors((prev) => ({
        ...prev,
        attachment: getSupervisorErrorMessage(
          err,
          'Failed to upload document.'
        ),
      }));
    } finally {
      setIsUploadingDoc(false);
      e.target.value = '';
    }
  }

  function validateForm(): boolean {
    const nextErrors: FormFieldErrors = {};

    if (
      mode === 'create' &&
      assignmentScope === 'SPECIFIC_STUDENT' &&
      !studentId.trim()
    ) {
      nextErrors.studentId = 'Please select an assigned student.';
    }

    if (
      taskType === 'TASK' &&
      selectedProjectOption === CUSTOM_PROJECT_OPTION &&
      customProjectName.trim().length > SUPERVISOR_INPUT_LIMITS.projectNameMax
    ) {
      nextErrors.projectName = `Project title must be at most ${SUPERVISOR_INPUT_LIMITS.projectNameMax} characters.`;
    }

    const trimmedTitle = title.trim();
    if (
      trimmedTitle.length < SUPERVISOR_INPUT_LIMITS.taskTitleMin ||
      trimmedTitle.length > SUPERVISOR_INPUT_LIMITS.taskTitleMax
    ) {
      nextErrors.title =
        taskType === 'PROJECT'
          ? `Project title must be between ${SUPERVISOR_INPUT_LIMITS.taskTitleMin} and ${SUPERVISOR_INPUT_LIMITS.taskTitleMax} characters.`
          : `Task title must be between ${SUPERVISOR_INPUT_LIMITS.taskTitleMin} and ${SUPERVISOR_INPUT_LIMITS.taskTitleMax} characters.`;
    }

    const trimmedInstructions = instructions.trim();
    if (
      trimmedInstructions.length < SUPERVISOR_INPUT_LIMITS.taskInstructionsMin ||
      trimmedInstructions.length > SUPERVISOR_INPUT_LIMITS.taskInstructionsMax
    ) {
      nextErrors.instructions = `Instructions must be between ${SUPERVISOR_INPUT_LIMITS.taskInstructionsMin} and ${SUPERVISOR_INPUT_LIMITS.taskInstructionsMax} characters.`;
    }

    const dueDateError = validateIsoDateField(dueDate, {
      required: false,
      label: 'Due date',
    });
    if (dueDateError) {
      nextErrors.dueDate = dueDateError;
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isUploadingDoc || !validateForm()) return;

    const resolvedProjectName = getResolvedProjectName();
    const normalizedDueDate = toIsoEndOfDay(dueDate);
    const attachmentPayload = attachment
      ? {
          attachmentName: attachment.attachmentName,
          attachmentUrl: attachment.attachmentUrl,
          attachmentMimeType: attachment.attachmentMimeType,
          attachmentSizeBytes:
            attachment.attachmentSizeBytes > 0
              ? attachment.attachmentSizeBytes
              : null,
        }
      : {
          attachmentName: null,
          attachmentUrl: null,
          attachmentMimeType: null,
          attachmentSizeBytes: null,
        };

    if (mode === 'create') {
      await props.onSubmit({
        assignmentScope,
        ...(assignmentScope === 'SPECIFIC_STUDENT' ? { studentId } : {}),
        taskType,
        projectName: resolvedProjectName,
        title: title.trim(),
        instructions: instructions.trim(),
        dueDate: normalizedDueDate,
        ...attachmentPayload,
      });
      return;
    }

    await props.onSubmit({
      taskType,
      projectName: resolvedProjectName,
      title: title.trim(),
      instructions: instructions.trim(),
      dueDate: normalizedDueDate,
      ...attachmentPayload,
    });
  }

  const projectOptions = [
    { value: '', label: 'No project (standalone task)' },
    ...projects.map((p) => ({
      value: p.title,
      label: p.title,
    })),
    {
      value: CUSTOM_PROJECT_OPTION,
      label: '+ Enter a new project title...',
    },
  ];

  const isBusy = isSubmitting || isUploadingDoc;

  return (
    <Card>
      <form onSubmit={(e) => void handleSubmit(e)} noValidate>
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>
            {mode === 'create'
              ? taskType === 'PROJECT'
                ? 'Create & Assign Project'
                : 'Create & Assign Task'
              : 'Edit Task Details'}
          </CardTitle>
          <CardDescription>
            {mode === 'create'
              ? 'Mark whether you are creating a full Project (e.g. Gym Management System) or a Task/Subtask under a project, with document upload and student assignment.'
              : `Updating assigned item for ${props.studentLabel}.`}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          {serverError && (
            <Alert variant="error" title="Could not save">
              {serverError}
            </Alert>
          )}

          {/* Radio toggle: Mark as Project or Task */}
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">
              Type <span className="text-destructive">*</span>
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={cn(
                  'flex items-start gap-3 rounded-lg border p-3 transition-colors cursor-pointer',
                  taskType === 'PROJECT'
                    ? 'border-primary bg-primary-light/60'
                    : 'border-border bg-background hover:bg-muted/40'
                )}
              >
                <input
                  type="radio"
                  name="supervisor-task-type"
                  value="PROJECT"
                  checked={taskType === 'PROJECT'}
                  onChange={() => {
                    setTaskType('PROJECT');
                    setFieldErrors((prev) => ({ ...prev, projectName: undefined }));
                  }}
                  className="mt-1 accent-primary cursor-pointer"
                />
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Project
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Assign a full project (e.g. Gym Management System) with brief
                    document, score, and deadline.
                  </p>
                </div>
              </label>

              <label
                className={cn(
                  'flex items-start gap-3 rounded-lg border p-3 transition-colors cursor-pointer',
                  taskType === 'TASK'
                    ? 'border-primary bg-primary-light/60'
                    : 'border-border bg-background hover:bg-muted/40'
                )}
              >
                <input
                  type="radio"
                  name="supervisor-task-type"
                  value="TASK"
                  checked={taskType === 'TASK'}
                  onChange={() => setTaskType('TASK')}
                  className="mt-1 accent-primary cursor-pointer"
                />
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Task / Subtask
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Assign a task (e.g. Authentication) and select or enter its
                    Project Title.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Assignment Target: Specific Student or All Assigned Students */}
          {mode === 'create' ? (
            <div className="space-y-4">
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-foreground">
                  Assignment Target <span className="text-destructive">*</span>
                </span>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setAssignmentScope('SPECIFIC_STUDENT')}
                    className={cn(
                      'rounded-lg border p-3 text-left transition-colors cursor-pointer',
                      assignmentScope === 'SPECIFIC_STUDENT'
                        ? 'border-primary bg-primary-light/60'
                        : 'border-border bg-background hover:bg-muted/40'
                    )}
                  >
                    <p className="text-sm font-semibold text-foreground">
                      Specific Student
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Assign this {taskType === 'PROJECT' ? 'project' : 'task'}{' '}
                      to one selected intern.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAssignmentScope('ALL_ASSIGNED_STUDENTS');
                      setFieldErrors((prev) => ({
                        ...prev,
                        studentId: undefined,
                      }));
                    }}
                    className={cn(
                      'rounded-lg border p-3 text-left transition-colors cursor-pointer',
                      assignmentScope === 'ALL_ASSIGNED_STUDENTS'
                        ? 'border-primary bg-primary-light/60'
                        : 'border-border bg-background hover:bg-muted/40'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground">
                        All Assigned Students
                      </p>
                      <Badge variant="primary">{props.students.length}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Assign individually to every intern under your
                      supervision.
                    </p>
                  </button>
                </div>
              </div>

              {assignmentScope === 'SPECIFIC_STUDENT' ? (
                <Select
                  label="Select Student"
                  required
                  placeholder="Select an assigned student"
                  value={studentId}
                  error={fieldErrors.studentId}
                  options={props.students.map((s) => ({
                    value: s.studentId,
                    label: `${s.studentName} (${s.studentIdentifier})`,
                  }))}
                  onChange={(e) => setStudentId(e.target.value)}
                />
              ) : (
                <Alert variant="info" title="Bulk Assignment">
                  An individual copy will be assigned to all{' '}
                  {props.students.length} assigned student
                  {props.students.length === 1 ? '' : 's'} (skipping any whose
                  final evaluation is already submitted).
                </Alert>
              )}
            </div>
          ) : (
            <Input
              label="Assigned Student"
              value={props.studentLabel}
              disabled
            />
          )}

          {/* If Task is selected: Project Title field to choose from dropdown or enter */}
          {taskType === 'TASK' && (
            <div className="space-y-3">
              <Select
                label="Project Title (Optional)"
                value={selectedProjectOption}
                options={projectOptions}
                hint="Select an existing project from the dropdown or choose 'Enter a new project title...'."
                onChange={(e) => setSelectedProjectOption(e.target.value)}
              />

              {selectedProjectOption === CUSTOM_PROJECT_OPTION && (
                <Input
                  label="Enter Project Title"
                  placeholder="e.g. Gym Management System"
                  maxLength={SUPERVISOR_INPUT_LIMITS.projectNameMax}
                  value={customProjectName}
                  error={fieldErrors.projectName}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCustomProjectName(next);
                    if (
                      fieldErrors.projectName &&
                      next.trim().length <=
                        SUPERVISOR_INPUT_LIMITS.projectNameMax
                    ) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        projectName: undefined,
                      }));
                    }
                  }}
                />
              )}
            </div>
          )}

          {/* Title: Project Title when Project is checked, Task Title when Task is checked */}
          <Input
            label={taskType === 'PROJECT' ? 'Project Title' : 'Task Title'}
            required
            maxLength={SUPERVISOR_INPUT_LIMITS.taskTitleMax}
            placeholder={
              taskType === 'PROJECT'
                ? 'e.g. Gym Management System'
                : 'e.g. Authentication or Database Design'
            }
            value={title}
            error={fieldErrors.title}
            onChange={(e) => {
              const next = e.target.value;
              setTitle(next);
              const trimmed = next.trim();
              if (
                fieldErrors.title &&
                trimmed.length >= SUPERVISOR_INPUT_LIMITS.taskTitleMin &&
                trimmed.length <= SUPERVISOR_INPUT_LIMITS.taskTitleMax
              ) {
                setFieldErrors((prev) => ({ ...prev, title: undefined }));
              }
            }}
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="task-instructions"
              className="text-sm font-medium text-foreground"
            >
              Instructions <span className="ml-0.5 text-destructive">*</span>
            </label>
            <textarea
              id="task-instructions"
              rows={5}
              maxLength={SUPERVISOR_INPUT_LIMITS.taskInstructionsMax}
              aria-invalid={Boolean(fieldErrors.instructions)}
              placeholder={
                taskType === 'PROJECT'
                  ? 'Describe project goals, architecture requirements, repository collaboration rules, and deliverables...'
                  : 'Describe expected deliverables, technical criteria, and submission expectations...'
              }
              value={instructions}
              onChange={(e) => {
                const next = e.target.value;
                setInstructions(next);
                const trimmed = next.trim();
                if (
                  fieldErrors.instructions &&
                  trimmed.length >=
                    SUPERVISOR_INPUT_LIMITS.taskInstructionsMin &&
                  trimmed.length <= SUPERVISOR_INPUT_LIMITS.taskInstructionsMax
                ) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    instructions: undefined,
                  }));
                }
              }}
              className={cn(
                'w-full rounded-md border border-border bg-background px-3 py-2',
                'text-sm text-foreground placeholder:text-muted-foreground',
                'focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent',
                fieldErrors.instructions &&
                  'border-destructive focus:ring-destructive'
              )}
            />
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-destructive">
                {fieldErrors.instructions ?? ''}
              </span>
              <span className="text-muted-foreground tabular-nums">
                {instructions.length} /{' '}
                {SUPERVISOR_INPUT_LIMITS.taskInstructionsMax}
              </span>
            </div>
          </div>

          {/* Reference Document Upload */}
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label
                  htmlFor="task-brief-doc"
                  className="text-sm font-medium text-foreground"
                >
                  {taskType === 'PROJECT'
                    ? 'Project Specification Document (Optional)'
                    : 'Task Brief / Reference Document (Optional)'}
                </label>
                <p className="text-xs text-muted-foreground">
                  Upload a PDF, DOC/DOCX, PPT/PPTX, PNG, or JPG/JPEG file (max
                  10 MB).
                </p>
              </div>
              {isUploadingDoc && (
                <Badge variant="warning">Uploading document...</Badge>
              )}
            </div>

            {attachment ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <Badge variant="success">Attached</Badge>
                  <span className="font-medium text-foreground">
                    {attachment.attachmentName}
                  </span>
                  {attachment.attachmentSizeBytes > 0 && (
                    <span className="text-muted-foreground">
                      ({formatBytes(attachment.attachmentSizeBytes)})
                    </span>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => setAttachment(null)}
                >
                  Remove
                </Button>
              </div>
            ) : (
              <input
                id="task-brief-doc"
                type="file"
                accept={ALLOWED_FILE_ACCEPT}
                disabled={isBusy}
                onChange={(e) => void handleFileChange(e)}
                className="block w-full text-xs text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-background file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-foreground hover:file:bg-muted cursor-pointer"
              />
            )}

            {fieldErrors.attachment && (
              <p className="text-xs text-destructive">
                {fieldErrors.attachment}
              </p>
            )}
          </div>

          <Input
            label="Due Date (Optional)"
            type="date"
            value={dueDate}
            error={fieldErrors.dueDate}
            onChange={(e) => {
              const next = e.target.value;
              setDueDate(next);
              if (fieldErrors.dueDate) {
                const err = validateIsoDateField(next, {
                  required: false,
                  label: 'Due date',
                });
                setFieldErrors((prev) => ({
                  ...prev,
                  dueDate: err ?? undefined,
                }));
              }
            }}
          />
        </CardContent>

        <CardFooter className="justify-end gap-3 border-t border-border pt-4">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={onCancel}
            >
              Cancel
            </Button>
          )}
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            disabled={isUploadingDoc}
          >
            {mode === 'create'
              ? taskType === 'PROJECT'
                ? assignmentScope === 'ALL_ASSIGNED_STUDENTS'
                  ? 'Assign Project to All Students'
                  : 'Assign Project'
                : assignmentScope === 'ALL_ASSIGNED_STUDENTS'
                  ? 'Assign Task to All Students'
                  : 'Assign Task'
              : 'Save Changes'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

export function CreateSupervisorTaskClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultStudentId = searchParams.get('studentId') ?? '';

  const { students, isLoading, error } = useAssignedStudents();
  const [projects, setProjects] = useState<SupervisorProject[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchSupervisorProjects()
      .then((list) => {
        if (active) {
          setProjects(list);
        }
      })
      .catch(() => {
        // Non-blocking: supervisor can still enter a custom project title
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateTask(payload: CreateTaskPayload) {
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const result = await createSupervisorTask(payload);
      setIsSubmitting(false);
      if (result.createdCount === 1 && result.tasks[0]) {
        router.replace(
          `/supervisor/tasks/${encodeURIComponent(result.tasks[0].id)}`
        );
        return;
      }
      router.replace('/supervisor/tasks');
    } catch (err) {
      setSubmitError(getSupervisorErrorMessage(err, 'Failed to create task.'));
      setIsSubmitting(false);
    }
  }

  return (
    <RoleGuard allowedRoles={['SUPERVISOR']}>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Assign New Project or Task
            </h1>
            <p className="text-sm text-muted-foreground">
              Create and assign a Project or Task/Subtask to one or all of your
              interns.
            </p>
          </div>
          <Link
            href="/supervisor/tasks"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Back to Tasks
          </Link>
        </div>

        {error && (
          <Alert variant="error" title="Could not load assigned students">
            {error}
          </Alert>
        )}

        {isLoading ? (
          <Card>
            <CardContent className="p-0">
              <PageLoader message="Loading assigned students..." />
            </CardContent>
          </Card>
        ) : students.length === 0 ? (
          <Card>
            <CardContent className="p-0">
              <EmptyState
                title="No assigned students available"
                description="You can only assign tasks after your Company Representative assigns internship students to you."
              />
            </CardContent>
          </Card>
        ) : (
          <TaskForm
            mode="create"
            students={students}
            projects={projects}
            defaultStudentId={defaultStudentId}
            isSubmitting={isSubmitting}
            serverError={submitError}
            onCancel={() => router.push('/supervisor/tasks')}
            onSubmit={handleCreateTask}
          />
        )}
      </div>
    </RoleGuard>
  );
}
