import { prisma } from '../../../config/prisma';
import { localSupervisorAttachmentStorage } from './attachment-storage';
import {
  mapPrismaPlacementRecord,
  mapPrismaTaskRecord,
  PLACEMENT_WITH_RELATIONS_INCLUDE,
  TASK_WITH_RELATIONS_INCLUDE,
} from './placement.mapper';
import type {
  EvaluationSummaryRecord,
  StoredAttachmentRecord,
  SupervisorPlacementRecord,
  SupervisorProjectRecord,
  SupervisorTaskRecord,
  TaskEvaluationRecord,
  TaskSubmissionRecord,
} from '../types/supervisor.records';
import type {
  SubmissionReviewStatus,
  SupervisorTaskStatus,
  SupervisorTaskType,
} from '../types/tasks.types';

export interface CreateTaskPersistenceData {
  placementId: string;
  supervisorId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  taskType: SupervisorTaskType;
  projectName: string | null;
  title: string;
  instructions: string;
  maxScore: number;
  dueDate: string | null;
  attachmentName: string | null;
  attachmentUrl: string | null;
  attachmentMimeType: string | null;
  attachmentSizeBytes: number | null;
}

export interface CreateSubmissionPersistenceData {
  taskId: string;
  studentId: string;
  version: number;
  submissionText: string;
  attachmentName: string | null;
  attachmentUrl: string | null;
  attachmentMimeType: string | null;
  attachmentSizeBytes: number | null;
  repositoryUrl: string | null;
  liveDemoUrl: string | null;
}

export interface UpsertTaskEvaluationData {
  taskId: string;
  placementId: string;
  supervisorId: string;
  studentId: string;
  awardedScore: number;
  feedback: string;
}

export interface SaveAttachmentPersistenceData {
  attachmentName: string;
  attachmentMimeType: string;
  attachmentSizeBytes: number;
  uploadedById: string;
  content: Buffer;
}

export interface CreateProjectPersistenceData {
  supervisorId: string;
  title: string;
  description: string | null;
}

export interface ISupervisorTaskRepository {
  findProjectsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorProjectRecord[]>;
  createProject(
    data: CreateProjectPersistenceData
  ): Promise<SupervisorProjectRecord>;
  findTasksBySupervisor(supervisorId: string): Promise<SupervisorTaskRecord[]>;
  findTaskById(taskId: string): Promise<SupervisorTaskRecord | null>;
  findTasksByStudentId(studentId: string): Promise<SupervisorTaskRecord[]>;
  findPlacementById(
    placementId: string
  ): Promise<SupervisorPlacementRecord | null>;
  findPlacementEvaluationSummary(
    placementId: string
  ): Promise<EvaluationSummaryRecord | undefined>;
  findSubmissionsByTaskIds(taskIds: string[]): Promise<TaskSubmissionRecord[]>;
  findEvaluationsByTaskIds(taskIds: string[]): Promise<TaskEvaluationRecord[]>;
  createTask(data: CreateTaskPersistenceData): Promise<SupervisorTaskRecord>;
  updateTask(
    taskId: string,
    patch: Partial<
      Pick<
        SupervisorTaskRecord,
        | 'taskType'
        | 'projectName'
        | 'title'
        | 'instructions'
        | 'maxScore'
        | 'awardedScore'
        | 'dueDate'
        | 'attachmentName'
        | 'attachmentUrl'
        | 'attachmentMimeType'
        | 'attachmentSizeBytes'
        | 'status'
        | 'cancelledAt'
        | 'cancelReason'
      >
    >
  ): Promise<SupervisorTaskRecord>;
  deleteTaskById(taskId: string): Promise<void>;
  createSubmission(
    data: CreateSubmissionPersistenceData
  ): Promise<TaskSubmissionRecord>;
  updateSubmissionReview(
    submissionId: string,
    status: SubmissionReviewStatus,
    feedback: string,
    reviewerId: string
  ): Promise<TaskSubmissionRecord>;
  upsertTaskEvaluation(
    data: UpsertTaskEvaluationData
  ): Promise<TaskEvaluationRecord>;
  saveAttachment(
    data: SaveAttachmentPersistenceData
  ): Promise<StoredAttachmentRecord>;
  findAttachmentById(
    attachmentId: string
  ): Promise<StoredAttachmentRecord | null>;
}

function mapSubmission(sub: {
  id: string;
  taskId: string;
  studentId: string;
  version: number;
  submissionText: string;
  attachmentName: string | null;
  attachmentUrl: string | null;
  attachmentMimeType: string | null;
  attachmentSizeBytes: number | null;
  repositoryUrl: string | null;
  liveDemoUrl: string | null;
  status: SubmissionReviewStatus;
  supervisorFeedback: string | null;
  reviewedById: string | null;
  reviewedAt: Date | null;
  submittedAt: Date;
}): TaskSubmissionRecord {
  return {
    id: sub.id,
    taskId: sub.taskId,
    studentId: sub.studentId,
    version: sub.version,
    submissionText: sub.submissionText,
    attachmentName: sub.attachmentName,
    attachmentUrl: sub.attachmentUrl,
    attachmentMimeType: sub.attachmentMimeType,
    attachmentSizeBytes: sub.attachmentSizeBytes,
    repositoryUrl: sub.repositoryUrl,
    liveDemoUrl: sub.liveDemoUrl,
    status: sub.status,
    supervisorFeedback: sub.supervisorFeedback,
    reviewedById: sub.reviewedById,
    reviewedAt: sub.reviewedAt ? sub.reviewedAt.toISOString() : null,
    submittedAt: sub.submittedAt.toISOString(),
  };
}

function mapEvaluation(evaluation: {
  id: string;
  taskId: string;
  placementId: string;
  supervisorId: string;
  studentId: string;
  awardedScore: number;
  feedback: string;
  evaluatedAt: Date;
  updatedAt: Date;
}): TaskEvaluationRecord {
  return {
    id: evaluation.id,
    taskId: evaluation.taskId,
    placementId: evaluation.placementId,
    supervisorId: evaluation.supervisorId,
    studentId: evaluation.studentId,
    awardedScore: evaluation.awardedScore,
    feedback: evaluation.feedback,
    evaluatedAt: evaluation.evaluatedAt.toISOString(),
    updatedAt: evaluation.updatedAt.toISOString(),
  };
}

export class PrismaSupervisorTaskRepository implements ISupervisorTaskRepository {
  async findProjectsBySupervisor(
    supervisorId: string
  ): Promise<SupervisorProjectRecord[]> {
    const projects = await prisma.supervisorProject.findMany({
      where: { supervisorId },
      orderBy: { updatedAt: 'desc' },
    });
    return projects.map((project) => ({
      id: project.id,
      supervisorId: project.supervisorId,
      title: project.title,
      description: project.description,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    }));
  }

  async createProject(
    data: CreateProjectPersistenceData
  ): Promise<SupervisorProjectRecord> {
    const project = await prisma.supervisorProject.upsert({
      where: {
        supervisorId_title: {
          supervisorId: data.supervisorId,
          title: data.title,
        },
      },
      update: {
        ...(data.description !== null ? { description: data.description } : {}),
      },
      create: {
        supervisorId: data.supervisorId,
        title: data.title,
        description: data.description,
      },
    });
    return {
      id: project.id,
      supervisorId: project.supervisorId,
      title: project.title,
      description: project.description,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    };
  }

  async findTasksBySupervisor(
    supervisorId: string
  ): Promise<SupervisorTaskRecord[]> {
    const tasks = await prisma.supervisorTask.findMany({
      where: { supervisorId },
      include: TASK_WITH_RELATIONS_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    });
    return tasks.map(mapPrismaTaskRecord);
  }

  async findTaskById(taskId: string): Promise<SupervisorTaskRecord | null> {
    const task = await prisma.supervisorTask.findUnique({
      where: { id: taskId },
      include: TASK_WITH_RELATIONS_INCLUDE,
    });
    return task ? mapPrismaTaskRecord(task) : null;
  }

  async findTasksByStudentId(
    studentId: string
  ): Promise<SupervisorTaskRecord[]> {
    const tasks = await prisma.supervisorTask.findMany({
      where: { studentId },
      include: TASK_WITH_RELATIONS_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    });
    return tasks.map(mapPrismaTaskRecord);
  }

  async findPlacementById(
    placementId: string
  ): Promise<SupervisorPlacementRecord | null> {
    const placement = await prisma.placement.findUnique({
      where: { id: placementId },
      include: PLACEMENT_WITH_RELATIONS_INCLUDE,
    });
    return placement ? mapPrismaPlacementRecord(placement) : null;
  }

  async findPlacementEvaluationSummary(
    placementId: string
  ): Promise<EvaluationSummaryRecord | undefined> {
    const evaluation = await prisma.supervisorEvaluation.findFirst({
      where: { placementId },
    });
    if (!evaluation) return undefined;
    return {
      placementId: evaluation.placementId,
      status: evaluation.status,
      percentage: evaluation.percentage,
      submittedAt: evaluation.submittedAt
        ? evaluation.submittedAt.toISOString()
        : null,
    };
  }

  async findSubmissionsByTaskIds(
    taskIds: string[]
  ): Promise<TaskSubmissionRecord[]> {
    if (taskIds.length === 0) return [];
    const submissions = await prisma.taskSubmission.findMany({
      where: { taskId: { in: taskIds } },
      orderBy: { version: 'desc' },
    });
    return submissions.map(mapSubmission);
  }

  async findEvaluationsByTaskIds(
    taskIds: string[]
  ): Promise<TaskEvaluationRecord[]> {
    if (taskIds.length === 0) return [];
    const evaluations = await prisma.taskEvaluation.findMany({
      where: { taskId: { in: taskIds } },
    });
    return evaluations.map(mapEvaluation);
  }

  async createTask(
    data: CreateTaskPersistenceData
  ): Promise<SupervisorTaskRecord> {
    const created = await prisma.supervisorTask.create({
      data: {
        placementId: data.placementId,
        supervisorId: data.supervisorId,
        studentId: data.studentId,
        taskType: data.taskType,
        projectName: data.projectName,
        title: data.title,
        instructions: data.instructions,
        maxScore: data.maxScore,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        attachmentName: data.attachmentName,
        attachmentUrl: data.attachmentUrl,
        attachmentMimeType: data.attachmentMimeType,
        attachmentSizeBytes: data.attachmentSizeBytes,
        status: 'ASSIGNED' satisfies SupervisorTaskStatus,
      },
      include: TASK_WITH_RELATIONS_INCLUDE,
    });
    return mapPrismaTaskRecord(created);
  }

  async updateTask(
    taskId: string,
    patch: Partial<
      Pick<
        SupervisorTaskRecord,
        | 'taskType'
        | 'projectName'
        | 'title'
        | 'instructions'
        | 'maxScore'
        | 'awardedScore'
        | 'dueDate'
        | 'attachmentName'
        | 'attachmentUrl'
        | 'attachmentMimeType'
        | 'attachmentSizeBytes'
        | 'status'
        | 'cancelledAt'
        | 'cancelReason'
      >
    >
  ): Promise<SupervisorTaskRecord> {
    const updateData: {
      taskType?: SupervisorTaskType;
      projectName?: string | null;
      title?: string;
      instructions?: string;
      maxScore?: number;
      dueDate?: Date | null;
      attachmentName?: string | null;
      attachmentUrl?: string | null;
      attachmentMimeType?: string | null;
      attachmentSizeBytes?: number | null;
      status?: SupervisorTaskStatus;
      cancelledAt?: Date | null;
      cancelReason?: string | null;
    } = {};

    if (patch.taskType !== undefined) updateData.taskType = patch.taskType;
    if (patch.projectName !== undefined) updateData.projectName = patch.projectName;
    if (patch.title !== undefined) updateData.title = patch.title;
    if (patch.instructions !== undefined) updateData.instructions = patch.instructions;
    if (patch.maxScore !== undefined) updateData.maxScore = patch.maxScore;
    if (patch.dueDate !== undefined) {
      updateData.dueDate = patch.dueDate ? new Date(patch.dueDate) : null;
    }
    if (patch.attachmentName !== undefined) updateData.attachmentName = patch.attachmentName;
    if (patch.attachmentUrl !== undefined) updateData.attachmentUrl = patch.attachmentUrl;
    if (patch.attachmentMimeType !== undefined) {
      updateData.attachmentMimeType = patch.attachmentMimeType;
    }
    if (patch.attachmentSizeBytes !== undefined) {
      updateData.attachmentSizeBytes = patch.attachmentSizeBytes;
    }
    if (patch.status !== undefined) updateData.status = patch.status;
    if (patch.cancelledAt !== undefined) {
      updateData.cancelledAt = patch.cancelledAt
        ? new Date(patch.cancelledAt)
        : null;
    }
    if (patch.cancelReason !== undefined) updateData.cancelReason = patch.cancelReason;

    if (Object.keys(updateData).length === 0) {
      const existing = await prisma.supervisorTask.findUniqueOrThrow({
        where: { id: taskId },
        include: TASK_WITH_RELATIONS_INCLUDE,
      });
      return mapPrismaTaskRecord(existing);
    }

    const updated = await prisma.supervisorTask.update({
      where: { id: taskId },
      data: updateData,
      include: TASK_WITH_RELATIONS_INCLUDE,
    });
    return mapPrismaTaskRecord(updated);
  }

  async deleteTaskById(taskId: string): Promise<void> {
    await prisma.supervisorTask.delete({
      where: { id: taskId },
    });
  }

  async createSubmission(
    data: CreateSubmissionPersistenceData
  ): Promise<TaskSubmissionRecord> {
    const created = await prisma.taskSubmission.create({
      data: {
        taskId: data.taskId,
        studentId: data.studentId,
        version: data.version,
        submissionText: data.submissionText,
        attachmentName: data.attachmentName,
        attachmentUrl: data.attachmentUrl,
        attachmentMimeType: data.attachmentMimeType,
        attachmentSizeBytes: data.attachmentSizeBytes,
        repositoryUrl: data.repositoryUrl,
        liveDemoUrl: data.liveDemoUrl,
        status: 'PENDING_REVIEW',
      },
    });
    return mapSubmission(created);
  }

  async updateSubmissionReview(
    submissionId: string,
    status: SubmissionReviewStatus,
    feedback: string,
    reviewerId: string
  ): Promise<TaskSubmissionRecord> {
    const updated = await prisma.taskSubmission.update({
      where: { id: submissionId },
      data: {
        status,
        supervisorFeedback: feedback,
        reviewedById: reviewerId,
        reviewedAt: new Date(),
      },
    });
    return mapSubmission(updated);
  }

  async upsertTaskEvaluation(
    data: UpsertTaskEvaluationData
  ): Promise<TaskEvaluationRecord> {
    const now = new Date();
    const record = await prisma.taskEvaluation.upsert({
      where: { taskId: data.taskId },
      update: {
        awardedScore: data.awardedScore,
        feedback: data.feedback,
      },
      create: {
        taskId: data.taskId,
        placementId: data.placementId,
        supervisorId: data.supervisorId,
        studentId: data.studentId,
        awardedScore: data.awardedScore,
        feedback: data.feedback,
        evaluatedAt: now,
      },
    });
    return mapEvaluation(record);
  }

  async saveAttachment(
    data: SaveAttachmentPersistenceData
  ): Promise<StoredAttachmentRecord> {
    return localSupervisorAttachmentStorage.save(data);
  }

  async findAttachmentById(
    attachmentId: string
  ): Promise<StoredAttachmentRecord | null> {
    return localSupervisorAttachmentStorage.findById(attachmentId);
  }
}

export const supervisorTaskRepository: ISupervisorTaskRepository =
  new PrismaSupervisorTaskRepository();
