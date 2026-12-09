import supervisorRoutes from './supervisor.routes';
import { supervisorTasksService } from './services/tasks.service';

export { supervisorRoutes, supervisorTasksService };
export type {
  CreateTasksResultDTO,
  StudentFacingTaskDTO,
  SubmitStudentTaskInput,
  SupervisorTaskStatus,
  TaskAssignmentScope,
  TaskSubmissionDTO,
  UploadedAttachmentDTO,
} from './types/tasks.types';
