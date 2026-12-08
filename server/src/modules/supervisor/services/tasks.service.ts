import path from 'node:path';
import type { PaginationMeta } from '../../../shared/types/common.types';
import { AppError } from '../../../shared/utils/AppError';
import { supervisorNotificationEventBus } from '../domain/notifications.events';
import { TASK_STATE_POLICY } from '../domain/task.state';
import {
  recordBelongsToSupervisor,
  type StoredAttachmentRecord,
  type SupervisorTaskRecord,
  type TaskEvaluationRecord,
  type TaskSubmissionRecord,
} from '../types/supervisor.records';
import {
  supervisorPlacementRepository,
  type ISupervisorPlacementRepository,
} from '../repositories/placement.repository';
import {
  supervisorTaskRepository,
  type ISupervisorTaskRepository,
} from '../repositories/task.repository';
import { verifySupervisorPlacementAccess } from '../shared/placement-access.guard';
import type {
  CancelTaskInput,
  CreateTaskInput,
  CreateTasksResultDTO,
  ListStudentTasksQuery,
  ListTasksQuery,
  ReviewTaskInput,
  StudentFacingTaskDTO,
  SubmitStudentTaskInput,
  SupervisorProjectDTO,
  SupervisorTaskDetailDTO,
  SupervisorTaskListItemDTO,
  UpdateTaskInput,
  UpdateTaskScoreInput,
  UploadedAttachmentDTO,
} from '../types/tasks.types';
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  hasAllowedAttachmentExtension,
  MAX_ATTACHMENT_SIZE_BYTES,
} from '../validations/tasks.validation';

interface PaginatedTasksResult {
  items: SupervisorTaskListItemDTO[];
  pagination: PaginationMeta;
}

class SupervisorTasksService {
  constructor(
    private readonly taskRepo: ISupervisorTaskRepository,
    private readonly placementRepo: ISupervisorPlacementRepository
  ) {}

  private async getAuthorizedTask(
    supervisorId: string,
    taskId: string
  ): Promise<SupervisorTaskRecord> {
    const task = await this.taskRepo.findTaskById(taskId);
    if (!task) {
      throw new AppError('Task not found.', 404, 'NOT_FOUND');
    }

    if (!recordBelongsToSupervisor(task.supervisorId, supervisorId)) {
      throw new AppError(
        'You are not authorized to access this task.',
        403,
        'FORBIDDEN'
      );
    }

    return task;
  }

  private buildListItem(
    task: SupervisorTaskRecord,
    submissions: TaskSubmissionRecord[],
    evaluation: TaskEvaluationRecord | undefined,
    evaluationLocked: boolean
  ): SupervisorTaskListItemDTO {
    const sorted = [...submissions].sort((a, b) => b.version - a.version);
    const latest = sorted[0];

    return {
      id: task.id,
      placementId: task.placementId,
      studentId: task.studentId,
      studentName: task.studentName,
      studentIdentifier: task.studentIdentifier,
      taskType: task.taskType,
      projectName: task.projectName,
      title: task.title,
      instructions: task.instructions,
      maxScore: task.maxScore,
      awardedScore: evaluation ? evaluation.awardedScore : task.awardedScore,
      dueDate: task.dueDate,
      attachmentName: task.attachmentName,
      attachmentUrl: task.attachmentUrl,
      attachmentMimeType: task.attachmentMimeType,
      attachmentSizeBytes: task.attachmentSizeBytes,
      status: task.status,
      submissionsCount: sorted.length,
      latestSubmissionVersion: latest?.version ?? null,
      latestSubmittedAt: latest?.submittedAt ?? null,
      hasEvaluation: Boolean(evaluation),
      evaluationLocked,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    };
  }

  private async assembleTaskDetail(task: SupervisorTaskRecord): Promise<SupervisorTaskDetailDTO> {
    const [submissions, evaluations, evalSummary] = await Promise.all([
      this.taskRepo.findSubmissionsByTaskIds([task.id]),
      this.taskRepo.findEvaluationsByTaskIds([task.id]),
      this.taskRepo.findPlacementEvaluationSummary(task.placementId),
    ]);

    const sortedSubmissions = [...submissions].sort((a, b) => b.version - a.version);
    const activeEvaluation = evaluations[0];
    const evaluationLocked = TASK_STATE_POLICY.isEvaluationSubmitted(evalSummary);
    const listItem = this.buildListItem(
      task,
      sortedSubmissions,
      activeEvaluation,
      evaluationLocked
    );

    return {
      ...listItem,
      cancelledAt: task.cancelledAt,
      cancelReason: task.cancelReason,
      canEdit: TASK_STATE_POLICY.canEditTask(task, evalSummary),
      canHardDelete: TASK_STATE_POLICY.canHardDeleteTask(
        sortedSubmissions.length,
        activeEvaluation,
        evalSummary
      ),
      canCancel: TASK_STATE_POLICY.canCancelTask(task, evalSummary),
      canReview: TASK_STATE_POLICY.canReviewTask(
        task,
        sortedSubmissions.length,
        evalSummary
      ),
      canEditScore: TASK_STATE_POLICY.canEditTaskScore(
        task,
        activeEvaluation,
        evalSummary
      ),
      submissions: sortedSubmissions,
      activeEvaluation: activeEvaluation ?? null,
    };
  }

  private async ensureProjectRegistered(
    supervisorId: string,
    projectName: string | null | undefined
  ): Promise<void> {
    const trimmed = projectName?.trim();
    if (!trimmed) return;
    const existing = await this.taskRepo.findProjectsBySupervisor(supervisorId);
    const matches = existing.some(
      (p) => p.title.toLowerCase() === trimmed.toLowerCase()
    );
    if (!matches) {
      await this.taskRepo.createProject({
        supervisorId,
        title: trimmed,
        description: null,
      });
    }
  }

  async listSupervisorProjects(
    supervisorId: string
  ): Promise<SupervisorProjectDTO[]> {
    const projects = await this.taskRepo.findProjectsBySupervisor(supervisorId);
    return [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async listSupervisorTasks(
    supervisorId: string,
    query: ListTasksQuery
  ): Promise<PaginatedTasksResult> {
    const tasks = await this.taskRepo.findTasksBySupervisor(supervisorId);
    const taskIds = tasks.map((t) => t.id);

    const [submissions, evaluations] = await Promise.all([
      this.taskRepo.findSubmissionsByTaskIds(taskIds),
      this.taskRepo.findEvaluationsByTaskIds(taskIds),
    ]);

    const evalSummaryByPlacement = new Map<string, boolean>();
    const uniquePlacementIds = Array.from(new Set(tasks.map((t) => t.placementId)));
    await Promise.all(
      uniquePlacementIds.map(async (placementId) => {
        const summary = await this.taskRepo.findPlacementEvaluationSummary(
          placementId
        );
        evalSummaryByPlacement.set(
          placementId,
          TASK_STATE_POLICY.isEvaluationSubmitted(summary)
        );
      })
    );

    const normalizedSearch = query.search?.toLowerCase() ?? '';
    const items = tasks
      .map((task) => {
        const taskSubs = submissions.filter((s) => s.taskId === task.id);
        const taskEval = evaluations.find((e) => e.taskId === task.id);
        const locked = evalSummaryByPlacement.get(task.placementId) ?? false;
        return this.buildListItem(task, taskSubs, taskEval, locked);
      })
      .filter((item) => {
        if (query.studentId && item.studentId !== query.studentId) {
          return false;
        }
        if (query.status && item.status !== query.status) {
          return false;
        }
        if (normalizedSearch) {
          const matchesTitle = item.title
            .toLowerCase()
            .includes(normalizedSearch);
          const matchesProject = (item.projectName ?? '')
            .toLowerCase()
            .includes(normalizedSearch);
          const matchesStudent = item.studentName
            .toLowerCase()
            .includes(normalizedSearch);
          const matchesIdentifier = item.studentIdentifier
            .toLowerCase()
            .includes(normalizedSearch);
          if (
            !matchesTitle &&
            !matchesProject &&
            !matchesStudent &&
            !matchesIdentifier
          ) {
            return false;
          }
        }
        return true;
      });

    const sortBy = query.sortBy ?? 'updatedAt';
    const direction = query.order === 'asc' ? 1 : -1;
    items.sort((a, b) => {
      const rawA = a[sortBy] ?? '';
      const rawB = b[sortBy] ?? '';
      return String(rawA).localeCompare(String(rawB)) * direction;
    });

    const page = Number.isInteger(query.page) && query.page > 0 ? query.page : 1;
    const limit =
      Number.isInteger(query.limit) && query.limit > 0 ? query.limit : 10;
    const totalItems = items.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    const safePage = Math.min(page, totalPages);
    const startIndex = (safePage - 1) * limit;

    return {
      items: items.slice(startIndex, startIndex + limit),
      pagination: {
        page: safePage,
        limit,
        totalItems,
        totalPages,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1,
      },
    };
  }

  async getSupervisorTaskDetails(
    supervisorId: string,
    taskId: string
  ): Promise<SupervisorTaskDetailDTO> {
    const task = await this.getAuthorizedTask(supervisorId, taskId);
    return this.assembleTaskDetail(task);
  }

  /**
   * FR-3.1 (#116): Create a workplace task assigned either to a specific student
   * or individually across all assigned students for this supervisor.
   */
  async createTask(
    supervisorId: string,
    dto: CreateTaskInput
  ): Promise<CreateTasksResultDTO> {
    const attachmentData = {
      attachmentName: dto.attachmentName ?? null,
      attachmentUrl: dto.attachmentUrl ?? null,
      attachmentMimeType: dto.attachmentMimeType ?? null,
      attachmentSizeBytes: dto.attachmentSizeBytes ?? null,
    };

    const resolvedProjectName =
      dto.taskType === 'PROJECT' ? dto.title.trim() : dto.projectName ?? null;

    if (dto.assignmentScope === 'SPECIFIC_STUDENT') {
      if (!dto.studentId) {
        throw new AppError(
          'Assigned student is required when assigning to a specific student.',
          422,
          'VALIDATION_ERROR'
        );
      }
      const placement = await verifySupervisorPlacementAccess(
        supervisorId,
        dto.studentId,
        this.placementRepo
      );
      const evalSummary = await this.taskRepo.findPlacementEvaluationSummary(
        placement.id
      );
      TASK_STATE_POLICY.assertEvaluationMutable(evalSummary);

      const created = await this.taskRepo.createTask({
        placementId: placement.id,
        supervisorId: placement.supervisorId,
        studentId: placement.studentId,
        studentName: placement.studentName,
        studentIdentifier: placement.studentIdentifier,
        taskType: dto.taskType,
        projectName: resolvedProjectName,
        title: dto.title,
        instructions: dto.instructions,
        maxScore: dto.maxScore,
        dueDate: dto.dueDate ?? null,
        ...attachmentData,
      });

      await this.ensureProjectRegistered(supervisorId, resolvedProjectName);

      const detail = await this.assembleTaskDetail(created);
      return {
        assignmentScope: 'SPECIFIC_STUDENT',
        createdCount: 1,
        skippedCount: 0,
        tasks: [detail],
      };
    }

    // ALL_ASSIGNED_STUDENTS: create an independent task per assigned placement
    const placements = await this.placementRepo.findPlacementsBySupervisor(
      supervisorId
    );
    if (placements.length === 0) {
      throw new AppError(
        'No students are currently assigned to your supervision.',
        404,
        'NOT_FOUND'
      );
    }

    const mutablePlacements = [];
    for (const placement of placements) {
      const evalSummary = await this.taskRepo.findPlacementEvaluationSummary(
        placement.id
      );
      if (!TASK_STATE_POLICY.isEvaluationSubmitted(evalSummary)) {
        mutablePlacements.push(placement);
      }
    }

    if (mutablePlacements.length === 0) {
      throw new AppError(
        'Cannot assign tasks because all assigned students already have submitted evaluations.',
        409,
        'CONFLICT'
      );
    }

    const createdDetails = await Promise.all(
      mutablePlacements.map(async (placement) => {
        const created = await this.taskRepo.createTask({
          placementId: placement.id,
          supervisorId: placement.supervisorId,
          studentId: placement.studentId,
          studentName: placement.studentName,
          studentIdentifier: placement.studentIdentifier,
          taskType: dto.taskType,
          projectName: resolvedProjectName,
          title: dto.title,
          instructions: dto.instructions,
          maxScore: dto.maxScore,
          dueDate: dto.dueDate ?? null,
          ...attachmentData,
        });
        return this.assembleTaskDetail(created);
      })
    );

    await this.ensureProjectRegistered(supervisorId, resolvedProjectName);

    for (const detail of createdDetails) {
      supervisorNotificationEventBus.emit({
        supervisorId,
        type: 'TASK_ASSIGNED',
        category: 'TASK',
        title: 'Task Assigned to Student',
        message: `Assigned "${detail.title}" to ${detail.studentName}.`,
        actionUrl: `/supervisor/tasks/${encodeURIComponent(detail.id)}`,
        entityId: detail.id,
        studentId: detail.studentId,
        occurredAt: new Date().toISOString(),
      });
    }

    return {
      assignmentScope: 'ALL_ASSIGNED_STUDENTS',
      createdCount: createdDetails.length,
      skippedCount: placements.length - createdDetails.length,
      tasks: createdDetails,
    };
  }

  /**
   * FR-3.2 (#117): Edit task details while final Supervisor evaluation is not submitted.
   */
  async updateTask(
    supervisorId: string,
    taskId: string,
    dto: UpdateTaskInput
  ): Promise<SupervisorTaskDetailDTO> {
    const task = await this.getAuthorizedTask(supervisorId, taskId);
    const [evaluations, evalSummary] = await Promise.all([
      this.taskRepo.findEvaluationsByTaskIds([task.id]),
      this.taskRepo.findPlacementEvaluationSummary(task.placementId),
    ]);

    TASK_STATE_POLICY.assertCanEditTask(task, evalSummary);

    const existingEvaluation = evaluations[0];
    if (
      dto.maxScore !== undefined &&
      existingEvaluation &&
      dto.maxScore < existingEvaluation.awardedScore
    ) {
      throw new AppError(
        `Maximum score (${dto.maxScore}) cannot be lower than the current awarded score (${existingEvaluation.awardedScore}). Adjust the task score first.`,
        422,
        'VALIDATION_ERROR'
      );
    }

    const nextTaskType = dto.taskType ?? task.taskType;
    const nextProjectName =
      nextTaskType === 'PROJECT'
        ? dto.title ?? task.title
        : dto.projectName !== undefined
          ? dto.projectName
          : task.projectName;

    const updated = await this.taskRepo.updateTask(task.id, {
      ...(dto.taskType !== undefined ? { taskType: dto.taskType } : {}),
      projectName: nextProjectName,
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.instructions !== undefined
        ? { instructions: dto.instructions }
        : {}),
      ...(dto.maxScore !== undefined ? { maxScore: dto.maxScore } : {}),
      ...(dto.dueDate !== undefined ? { dueDate: dto.dueDate } : {}),
      ...(dto.attachmentName !== undefined
        ? { attachmentName: dto.attachmentName }
        : {}),
      ...(dto.attachmentUrl !== undefined
        ? { attachmentUrl: dto.attachmentUrl }
        : {}),
      ...(dto.attachmentMimeType !== undefined
        ? { attachmentMimeType: dto.attachmentMimeType }
        : {}),
      ...(dto.attachmentSizeBytes !== undefined
        ? { attachmentSizeBytes: dto.attachmentSizeBytes }
        : {}),
    });

    await this.ensureProjectRegistered(supervisorId, nextProjectName);

    return this.assembleTaskDetail(updated);
  }

  /**
   * FR-3.3 (#118): Hard-delete a mistaken task only if zero submissions and zero evaluations exist.
   */
  async deleteTask(supervisorId: string, taskId: string): Promise<{ id: string }> {
    const task = await this.getAuthorizedTask(supervisorId, taskId);
    const [submissions, evaluations, evalSummary] = await Promise.all([
      this.taskRepo.findSubmissionsByTaskIds([task.id]),
      this.taskRepo.findEvaluationsByTaskIds([task.id]),
      this.taskRepo.findPlacementEvaluationSummary(task.placementId),
    ]);

    TASK_STATE_POLICY.assertCanHardDeleteTask(
      submissions.length,
      evaluations[0],
      evalSummary
    );

    await this.taskRepo.deleteTaskById(task.id);
    return { id: task.id };
  }

  /**
   * FR-3.4 (#119): Cancel a task cleanly, preserving audit history while excluding it from scoring.
   */
  async cancelTask(
    supervisorId: string,
    taskId: string,
    dto: CancelTaskInput
  ): Promise<SupervisorTaskDetailDTO> {
    const task = await this.getAuthorizedTask(supervisorId, taskId);
    const evalSummary = await this.taskRepo.findPlacementEvaluationSummary(
      task.placementId
    );
    TASK_STATE_POLICY.assertCanCancelTask(task, evalSummary);

    const updated = await this.taskRepo.updateTask(task.id, {
      status: 'CANCELLED',
      cancelledAt: new Date().toISOString(),
      cancelReason: dto.reason ?? null,
    });

    return this.assembleTaskDetail(updated);
  }

  /**
   * FR-3.6, FR-3.7, FR-3.8 (#122-#125): Review the latest student submission with feedback,
   * either returning for revision (RETURNED) or approving with a bounded score (REVIEWED)
   * while maintaining strictly one active TaskEvaluation per task.
   */
  async reviewTaskSubmission(
    supervisorId: string,
    taskId: string,
    dto: ReviewTaskInput
  ): Promise<SupervisorTaskDetailDTO> {
    const task = await this.getAuthorizedTask(supervisorId, taskId);
    const [submissions, evalSummary] = await Promise.all([
      this.taskRepo.findSubmissionsByTaskIds([task.id]),
      this.taskRepo.findPlacementEvaluationSummary(task.placementId),
    ]);

    TASK_STATE_POLICY.assertCanReviewTask(
      task,
      submissions.length,
      evalSummary
    );

    const latestSubmission = [...submissions].sort(
      (a, b) => b.version - a.version
    )[0];

    if (dto.decision === 'RETURNED') {
      await this.taskRepo.updateSubmissionReview(
        latestSubmission.id,
        'RETURNED',
        dto.feedback,
        supervisorId
      );
      const updated = await this.taskRepo.updateTask(task.id, {
        status: 'RETURNED',
      });
      supervisorNotificationEventBus.emit({
        supervisorId,
        type: 'TASK_REVIEWED',
        category: 'TASK',
        title: 'Task Returned for Revision',
        message: `Returned "${task.title}" (${task.studentName}) with review feedback.`,
        actionUrl: `/supervisor/tasks/${encodeURIComponent(task.id)}`,
        entityId: task.id,
        studentId: task.studentId,
        occurredAt: new Date().toISOString(),
      });
      return this.assembleTaskDetail(updated);
    }

    const awardedScore = dto.awardedScore ?? 0;
    TASK_STATE_POLICY.assertValidAwardedScore(awardedScore, task.maxScore);

    await this.taskRepo.updateSubmissionReview(
      latestSubmission.id,
      'APPROVED',
      dto.feedback,
      supervisorId
    );

    await this.taskRepo.upsertTaskEvaluation({
      taskId: task.id,
      placementId: task.placementId,
      supervisorId: task.supervisorId,
      studentId: task.studentId,
      awardedScore,
      feedback: dto.feedback,
    });

    const updated = await this.taskRepo.updateTask(task.id, {
      status: 'REVIEWED',
      awardedScore,
    });

    supervisorNotificationEventBus.emit({
      supervisorId,
      type: 'TASK_REVIEWED',
      category: 'TASK',
      title: 'Task Reviewed & Scored',
      message: `Reviewed "${task.title}" for ${task.studentName} (${awardedScore} / ${task.maxScore}).`,
      actionUrl: `/supervisor/tasks/${encodeURIComponent(task.id)}`,
      entityId: task.id,
      studentId: task.studentId,
      occurredAt: new Date().toISOString(),
    });

    return this.assembleTaskDetail(updated);
  }

  /**
   * FR-3.7 & FR-3.8 (#124, #125): Edit a task's awarded score while evaluation is DRAFT.
   */
  async updateTaskScore(
    supervisorId: string,
    taskId: string,
    dto: UpdateTaskScoreInput
  ): Promise<SupervisorTaskDetailDTO> {
    const task = await this.getAuthorizedTask(supervisorId, taskId);
    const [evaluations, evalSummary] = await Promise.all([
      this.taskRepo.findEvaluationsByTaskIds([task.id]),
      this.taskRepo.findPlacementEvaluationSummary(task.placementId),
    ]);

    const existingEvaluation = evaluations[0];
    TASK_STATE_POLICY.assertCanEditTaskScore(
      task,
      existingEvaluation,
      evalSummary
    );
    TASK_STATE_POLICY.assertValidAwardedScore(dto.awardedScore, task.maxScore);

    const feedback =
      dto.feedback ?? existingEvaluation?.feedback ?? 'Score updated by supervisor.';

    await this.taskRepo.upsertTaskEvaluation({
      taskId: task.id,
      placementId: task.placementId,
      supervisorId: task.supervisorId,
      studentId: task.studentId,
      awardedScore: dto.awardedScore,
      feedback,
    });

    const updated = await this.taskRepo.updateTask(task.id, {
      ...(task.taskType === 'PROJECT' && task.status !== 'REVIEWED'
        ? { status: 'REVIEWED' as const }
        : {}),
      awardedScore: dto.awardedScore,
    });

    return this.assembleTaskDetail(updated);
  }

  /**
   * Stores an uploaded .pdf, .doc, or .docx document (up to 5 MB) for either a
   * supervisor task brief or a student submission.
   */
  async saveUploadedAttachment(
    uploadedById: string,
    rawFileName: string,
    rawMimeType: string,
    content: Buffer
  ): Promise<UploadedAttachmentDTO> {
    const safeName = path.basename(rawFileName.trim());
    if (!safeName || !hasAllowedAttachmentExtension(safeName)) {
      throw new AppError(
        'Only .pdf, .doc, and .docx documents are allowed.',
        422,
        'VALIDATION_ERROR'
      );
    }

    const mimeType = rawMimeType.split(';')[0].trim() || 'application/octet-stream';
    if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(mimeType)) {
      throw new AppError(
        'Unsupported document MIME type. Allowed: PDF, DOC, DOCX.',
        422,
        'VALIDATION_ERROR'
      );
    }

    if (!Buffer.isBuffer(content) || content.length === 0) {
      throw new AppError(
        'Uploaded document cannot be empty.',
        422,
        'VALIDATION_ERROR'
      );
    }

    if (content.length > MAX_ATTACHMENT_SIZE_BYTES) {
      throw new AppError(
        'Uploaded document must not exceed 5 MB.',
        422,
        'VALIDATION_ERROR'
      );
    }

    const saved = await this.taskRepo.saveAttachment({
      attachmentName: safeName,
      attachmentMimeType: mimeType,
      attachmentSizeBytes: content.length,
      uploadedById,
      content,
    });

    return {
      id: saved.id,
      attachmentName: saved.attachmentName,
      attachmentUrl: `/api/supervisor/attachments/${saved.id}`,
      attachmentMimeType: saved.attachmentMimeType,
      attachmentSizeBytes: saved.attachmentSizeBytes,
    };
  }

  async getAttachmentForDownload(
    attachmentId: string
  ): Promise<StoredAttachmentRecord> {
    const record = await this.taskRepo.findAttachmentById(attachmentId);
    if (!record) {
      throw new AppError('Attachment not found.', 404, 'NOT_FOUND');
    }
    return record;
  }

  /**
   * FR-3.5 (#120, #121): Public Student contract to retrieve supervisor-assigned tasks
   * and versioned submission history for the authenticated student.
   */
  async listStudentAssignedTasks(
    studentId: string,
    query: ListStudentTasksQuery
  ): Promise<StudentFacingTaskDTO[]> {
    const tasks = await this.taskRepo.findTasksByStudentId(studentId);
    const filtered = query.status
      ? tasks.filter((t) => t.status === query.status)
      : tasks;

    const taskIds = filtered.map((t) => t.id);
    const [submissions, evaluations] = await Promise.all([
      this.taskRepo.findSubmissionsByTaskIds(taskIds),
      this.taskRepo.findEvaluationsByTaskIds(taskIds),
    ]);

    return filtered
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((task) => {
        const taskSubs = submissions
          .filter((s) => s.taskId === task.id)
          .sort((a, b) => b.version - a.version);
        const activeEvaluation =
          evaluations.find((e) => e.taskId === task.id) ?? null;

        return {
          id: task.id,
          placementId: task.placementId,
          supervisorId: task.supervisorId,
          taskType: task.taskType,
          projectName: task.projectName,
          title: task.title,
          instructions: task.instructions,
          maxScore: task.maxScore,
          awardedScore: activeEvaluation
            ? activeEvaluation.awardedScore
            : task.awardedScore,
          dueDate: task.dueDate,
          attachmentName: task.attachmentName,
          attachmentUrl: task.attachmentUrl,
          attachmentMimeType: task.attachmentMimeType,
          attachmentSizeBytes: task.attachmentSizeBytes,
          status: task.status,
          canSubmit: TASK_STATE_POLICY.canStudentSubmitTask(task.status),
          submissions: taskSubs,
          activeEvaluation,
          createdAt: task.createdAt,
          updatedAt: task.updatedAt,
        };
      });
  }

  /**
   * FR-3.5 (#120, #121): Allows the assigned student to submit or resubmit work with
   * optional document upload, GitHub repository link, and live demo link.
   */
  async submitTaskByStudent(
    studentId: string,
    taskId: string,
    dto: SubmitStudentTaskInput
  ): Promise<StudentFacingTaskDTO> {
    const task = await this.taskRepo.findTaskById(taskId);
    if (!task) {
      throw new AppError('Task not found.', 404, 'NOT_FOUND');
    }

    if (task.studentId !== studentId) {
      throw new AppError(
        'You are not authorized to submit work for this task.',
        403,
        'FORBIDDEN'
      );
    }

    TASK_STATE_POLICY.assertCanStudentSubmitTask(task);

    const existingSubmissions = await this.taskRepo.findSubmissionsByTaskIds([
      task.id,
    ]);
    const nextVersion = existingSubmissions.length + 1;

    await this.taskRepo.createSubmission({
      taskId: task.id,
      studentId,
      version: nextVersion,
      submissionText: dto.submissionText,
      attachmentName: dto.attachmentName ?? null,
      attachmentUrl: dto.attachmentUrl ?? null,
      attachmentMimeType: dto.attachmentMimeType ?? null,
      attachmentSizeBytes: dto.attachmentSizeBytes ?? null,
      repositoryUrl: dto.repositoryUrl ?? null,
      liveDemoUrl: dto.liveDemoUrl ?? null,
    });

    const updated = await this.taskRepo.updateTask(task.id, {
      status: 'SUBMITTED',
    });

    supervisorNotificationEventBus.emit({
      supervisorId: task.supervisorId,
      type: 'TASK_SUBMITTED',
      category: 'TASK',
      title:
        nextVersion > 1
          ? `Task Resubmitted (v${nextVersion})`
          : 'New Task Submission',
      message: `${task.studentName} submitted "${task.title}" for review.`,
      actionUrl: `/supervisor/tasks/${encodeURIComponent(task.id)}`,
      entityId: task.id,
      studentId,
      occurredAt: new Date().toISOString(),
    });

    const [submissions, evaluations] = await Promise.all([
      this.taskRepo.findSubmissionsByTaskIds([updated.id]),
      this.taskRepo.findEvaluationsByTaskIds([updated.id]),
    ]);

    const sortedSubs = [...submissions].sort((a, b) => b.version - a.version);
    const activeEvaluation = evaluations[0] ?? null;

    return {
      id: updated.id,
      placementId: updated.placementId,
      supervisorId: updated.supervisorId,
      taskType: updated.taskType,
      projectName: updated.projectName,
      title: updated.title,
      instructions: updated.instructions,
      maxScore: updated.maxScore,
      awardedScore: activeEvaluation
        ? activeEvaluation.awardedScore
        : updated.awardedScore,
      dueDate: updated.dueDate,
      attachmentName: updated.attachmentName,
      attachmentUrl: updated.attachmentUrl,
      attachmentMimeType: updated.attachmentMimeType,
      attachmentSizeBytes: updated.attachmentSizeBytes,
      status: updated.status,
      canSubmit: TASK_STATE_POLICY.canStudentSubmitTask(updated.status),
      submissions: sortedSubs,
      activeEvaluation,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }
}

export const supervisorTasksService = new SupervisorTasksService(
  supervisorTaskRepository,
  supervisorPlacementRepository
);
