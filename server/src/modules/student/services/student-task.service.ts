import type { Prisma } from '@prisma/client';
import { prisma } from '../../../config/prisma';
import { AppError } from '../../../shared/utils/AppError';
import type { StudentAssignedTaskDTO, StudentTaskStatus } from '../types';
import type {
  StudentTaskFilterQueryDTO,
  UpdateStudentTaskProgressDTO,
} from '../validations/task.validation';

const ALLOWED_TASK_TRANSITIONS: Record<
  StudentTaskStatus,
  readonly StudentTaskStatus[]
> = {
  PENDING: ['IN_PROGRESS'],
  IN_PROGRESS: ['SUBMITTED'],
  SUBMITTED: [],
  COMPLETED: [],
};

const TASK_WITH_ASSIGNER_INCLUDE = {
  assignedBy: {
    select: {
      id: true,
      name: true,
      role: true,
      mentorProfile: {
        select: {
          title: true,
          firstName: true,
          middleName: true,
          lastName: true,
        },
      },
    },
  },
} as const;

type TaskWithAssigner = Prisma.TaskGetPayload<{
  include: typeof TASK_WITH_ASSIGNER_INCLUDE;
}>;

function resolveAssignerName(task: TaskWithAssigner): string {
  if (task.assignedBy.mentorProfile) {
    return [
      task.assignedBy.mentorProfile.title,
      task.assignedBy.mentorProfile.firstName,
      task.assignedBy.mentorProfile.middleName,
      task.assignedBy.mentorProfile.lastName,
    ]
      .filter(Boolean)
      .join(' ');
  }
  return task.assignedBy.name;
}

function mapTaskToDTO(task: TaskWithAssigner): StudentAssignedTaskDTO {
  return {
    id: task.id,
    placementId: task.placementId,
    studentId: task.studentId,
    assignedById: task.assignedById,
    assignedByName: resolveAssignerName(task),
    assignedByRole: task.assignedBy.role,
    taskType: task.taskType,
    title: task.title,
    description: task.description,
    dueDate: task.dueDate ? task.dueDate.toISOString() : null,
    status: task.status,
    requiresArtifact: task.requiresArtifact,
    studentNote: task.studentNote,
    attachmentUrl: task.attachmentUrl,
    startedAt: task.startedAt ? task.startedAt.toISOString() : null,
    submittedAt: task.submittedAt ? task.submittedAt.toISOString() : null,
    completedAt: task.completedAt ? task.completedAt.toISOString() : null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

async function findActiveStudentPlacementId(
  studentUserId: string
): Promise<string | null> {
  const placement = await prisma.placement.findFirst({
    where: {
      studentId: studentUserId,
      status: { in: ['ACTIVE', 'ASSIGNED'] },
    },
    orderBy: [{ updatedAt: 'desc' }],
    select: { id: true },
  });
  return placement?.id ?? null;
}

export async function listStudentTasks(
  userId: string,
  filters: StudentTaskFilterQueryDTO = {}
): Promise<StudentAssignedTaskDTO[]> {
  const activePlacementId = await findActiveStudentPlacementId(userId);
  if (!activePlacementId) {
    return [];
  }

  const tasks = await prisma.task.findMany({
    where: {
      placementId: activePlacementId,
      studentId: userId,
      ...(filters.taskType ? { taskType: filters.taskType } : {}),
      ...(filters.status ? { status: filters.status } : {}),
    },
    include: TASK_WITH_ASSIGNER_INCLUDE,
    orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
  });

  return tasks.map(mapTaskToDTO);
}

export async function getStudentTaskById(
  userId: string,
  taskId: string
): Promise<StudentAssignedTaskDTO> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: TASK_WITH_ASSIGNER_INCLUDE,
  });

  if (!task) {
    throw new AppError('Assigned task not found.', 404, 'NOT_FOUND');
  }

  if (task.studentId !== userId) {
    throw new AppError(
      'You are not authorized to access another student task.',
      403,
      'FORBIDDEN'
    );
  }

  return mapTaskToDTO(task);
}

export async function updateStudentTaskProgress(
  userId: string,
  taskId: string,
  payload: UpdateStudentTaskProgressDTO
): Promise<StudentAssignedTaskDTO> {
  const existing = await prisma.task.findUnique({
    where: { id: taskId },
    include: TASK_WITH_ASSIGNER_INCLUDE,
  });

  if (!existing) {
    throw new AppError('Assigned task not found.', 404, 'NOT_FOUND');
  }

  if (existing.studentId !== userId) {
    throw new AppError(
      'You are not authorized to modify another student task.',
      403,
      'FORBIDDEN'
    );
  }

  const allowedNext = ALLOWED_TASK_TRANSITIONS[existing.status] ?? [];
  if (!allowedNext.includes(payload.status)) {
    throw new AppError(
      `Invalid task status transition from ${existing.status} to ${payload.status}.`,
      409,
      'INVALID_STATUS_TRANSITION'
    );
  }

  if (payload.status === 'SUBMITTED') {
    const note = payload.studentNote ?? existing.studentNote;
    if (!note || note.trim().length < 5) {
      throw new AppError(
        'Completion note (at least 5 characters) is required when submitting a task.',
        422,
        'VALIDATION_ERROR'
      );
    }

    const artifact = payload.attachmentUrl ?? existing.attachmentUrl;
    if (existing.requiresArtifact && !artifact) {
      throw new AppError(
        'An artifact URL is required to submit this task.',
        422,
        'VALIDATION_ERROR'
      );
    }
  }

  const now = new Date();
  const updated = await prisma.task.update({
    where: { id: existing.id },
    data: {
      status: payload.status,
      ...(payload.studentNote !== undefined
        ? { studentNote: payload.studentNote }
        : {}),
      ...(payload.attachmentUrl !== undefined
        ? { attachmentUrl: payload.attachmentUrl }
        : {}),
      ...(payload.status === 'IN_PROGRESS' && !existing.startedAt
        ? { startedAt: now }
        : {}),
      ...(payload.status === 'SUBMITTED' ? { submittedAt: now } : {}),
    },
    include: TASK_WITH_ASSIGNER_INCLUDE,
  });

  return mapTaskToDTO(updated);
}
