import supervisorRoutes from './supervisor.routes';
import { supervisorTasksService } from './services/tasks.service';

export { supervisorRoutes, supervisorTasksService };
export type {
  CreateTasksResultDTO,
  StudentFacingTaskDTO,
  SubmitStudentTaskInput,
  SupervisorTaskStatus,
  TaskAssignmentScope,
  TaskEvaluationDTO,
  TaskSubmissionDTO,
  UploadedAttachmentDTO,
} from './types/tasks.types';
