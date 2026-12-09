import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createTaskSchema,
  listTasksQuerySchema,
  reviewTaskSchema,
  updateTaskSchema,
} from '../validations/tasks.validation';
import { TASK_STATE_POLICY } from './task.state';

test('createTaskSchema and updateTaskSchema assign tasks and projects without score fields', () => {
  const createdTask = createTaskSchema.parse({
    assignmentScope: 'SPECIFIC_STUDENT',
    studentId: 'stu-1',
    taskType: 'TASK',
    title: 'Implement login audit logging',
    instructions: 'Add structured login attempt logging to the backend service.',
  });
  assert.equal(createdTask.taskType, 'TASK');

  const createdProject = createTaskSchema.parse({
    assignmentScope: 'ALL_ASSIGNED_STUDENTS',
    taskType: 'PROJECT',
    title: 'Inventory Dashboard Module',
    instructions: 'Deliver the complete inventory reporting workflow.',
  });
  assert.equal(createdProject.taskType, 'PROJECT');

  assert.throws(() =>
    createTaskSchema.parse({
      assignmentScope: 'SPECIFIC_STUDENT',
      studentId: 'stu-1',
      taskType: 'TASK',
      title: 'Legacy Scored Task',
      instructions: 'Should reject score properties.',
      maxScore: 20,
    })
  );

  const updated = updateTaskSchema.parse({
    title: 'Updated project deliverable',
  });
  assert.equal(updated.title, 'Updated project deliverable');
});

test('reviewTaskSchema validates approval and revision decisions without awardedScore', () => {
  const approved = reviewTaskSchema.parse({
    decision: 'REVIEWED',
    feedback: 'Clean architecture and complete deliverable.',
  });
  assert.equal(approved.decision, 'REVIEWED');

  assert.throws(() =>
    reviewTaskSchema.parse({
      decision: 'REVIEWED',
      feedback: 'Should reject awardedScore field.',
      awardedScore: 18,
    })
  );
});

test('listTasksQuerySchema parses hasSubmissions boolean filter for Submissions page', () => {
  const submittedOnly = listTasksQuerySchema.parse({
    hasSubmissions: 'true',
  });
  assert.equal(submittedOnly.hasSubmissions, true);

  const unassignedSubmissions = listTasksQuerySchema.parse({
    hasSubmissions: 'false',
  });
  assert.equal(unassignedSubmissions.hasSubmissions, false);
});

test('TASK_STATE_POLICY blocks task review before student submission exists', () => {
  const baseTask = {
    id: 'task-1',
    placementId: 'pl-1',
    supervisorId: 'sup-1',
    studentId: 'stu-1',
    studentName: 'Student One',
    studentIdentifier: 'DBU/001/16',
    taskType: 'TASK' as const,
    projectName: null,
    title: 'API Integration',
    instructions: 'Connect endpoints.',
    maxScore: 0,
    awardedScore: null,
    dueDate: null,
    attachmentName: null,
    attachmentUrl: null,
    attachmentMimeType: null,
    attachmentSizeBytes: null,
    status: 'ASSIGNED' as const,
    createdAt: '2026-12-08T10:00:00.000Z',
    updatedAt: '2026-12-08T10:00:00.000Z',
    cancelledAt: null,
    cancelReason: null,
  };

  assert.equal(TASK_STATE_POLICY.canReviewTask(baseTask, 0, undefined), false);
  assert.equal(TASK_STATE_POLICY.canReviewTask(baseTask, 1, undefined), true);
  assert.equal(
    TASK_STATE_POLICY.canHardDeleteTask(0, undefined, undefined),
    true
  );
  assert.equal(
    TASK_STATE_POLICY.canHardDeleteTask(1, undefined, undefined),
    false
  );
});
