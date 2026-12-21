import assert from 'node:assert/strict';
import test from 'node:test';
import { supervisorAttendanceEventBus } from './attendance.events';
import { supervisorNotificationEventBus } from './notifications.events';
import { composeNotificationsFeed } from '../services/notifications.service';
import type {
  RawNotificationEventInput,
  SupervisorDomainNotificationEvent,
} from '../types/notifications.types';
import { listNotificationsQuerySchema } from '../validations/notifications.validation';

const SAMPLE_SOURCES: RawNotificationEventInput[] = [
  {
    id: 'task-sub:1',
    type: 'TASK_SUBMITTED',
    category: 'TASK',
    title: 'New Task Submission',
    message: 'Student submitted Backend Task',
    actionUrl: '/supervisor/submissions/tsk-1',
    entityId: 'tsk-1',
    studentId: 'stu-1',
    createdAt: '2026-12-07T08:00:00.000Z',
  },
  {
    id: 'placement-assigned:plc-1',
    type: 'STUDENT_ASSIGNED',
    category: 'STUDENT',
    title: 'New Student Assigned',
    message: 'Abebe Bikila was assigned to your supervision.',
    actionUrl: '/supervisor/students/stu-1',
    entityId: 'plc-1',
    studentId: 'stu-1',
    createdAt: '2026-12-07T11:00:00.000Z',
  },
  {
    id: 'visit:1:SCHEDULED:1',
    type: 'VISIT_SCHEDULED',
    category: 'VISIT',
    title: 'Supervision Visit Awaiting Confirmation',
    message: 'Dr. Dawit scheduled a site visit.',
    actionUrl: '/supervisor/visits',
    entityId: 'vis-1',
    studentId: 'stu-1',
    createdAt: '2026-12-07T10:00:00.000Z',
  },
  {
    id: 'msg:1',
    type: 'MESSAGE_RECEIVED',
    category: 'MESSAGE',
    title: 'Message from Dr. Dawit',
    message: 'Please confirm tomorrow morning visit.',
    actionUrl: '/supervisor/messages?mentorId=men-1',
    entityId: 'msg-1',
    studentId: null,
    createdAt: '2026-12-07T09:00:00.000Z',
    forceRead: true,
  },
];

test('composeNotificationsFeed sorts chronologically, merges read state, and filters properly', () => {
  const full = composeNotificationsFeed(
    SAMPLE_SOURCES,
    {
      readIds: ['task-sub:1'],
      readAllBefore: null,
    },
    { unreadOnly: false }
  );

  assert.equal(full.totalCount, 4);
  assert.equal(full.unreadCount, 2);
  assert.equal(full.items[0]?.id, 'placement-assigned:plc-1');
  assert.equal(full.items[0]?.isRead, false);
  assert.equal(full.items[1]?.id, 'visit:1:SCHEDULED:1');
  assert.equal(full.items[1]?.isRead, false);
  assert.equal(full.items[2]?.isRead, true);
  assert.equal(full.items[3]?.isRead, true);

  const onlyStudents = composeNotificationsFeed(
    SAMPLE_SOURCES,
    { readIds: [], readAllBefore: null },
    { category: 'STUDENT', unreadOnly: true }
  );
  assert.equal(onlyStudents.items.length, 1);
  assert.equal(onlyStudents.items[0]?.actionUrl, '/supervisor/students/stu-1');

  const onlyVisits = composeNotificationsFeed(
    SAMPLE_SOURCES,
    { readIds: [], readAllBefore: null },
    { category: 'VISIT', unreadOnly: true }
  );
  assert.equal(onlyVisits.items.length, 1);
  assert.equal(onlyVisits.items[0]?.actionUrl, '/supervisor/visits');

  const clearedByCutoff = composeNotificationsFeed(
    SAMPLE_SOURCES,
    { readIds: [], readAllBefore: '2026-12-07T11:00:00.000Z' },
    { unreadOnly: true }
  );
  assert.equal(clearedByCutoff.unreadCount, 0);
  assert.equal(clearedByCutoff.items.length, 0);
});

test('supervisorNotificationEventBus bridges 5-day attendance alerts via GoF Observer', () => {
  const captured: SupervisorDomainNotificationEvent[] = [];
  const unsubscribe = supervisorNotificationEventBus.subscribe((event) => {
    captured.push(event);
  });

  supervisorAttendanceEventBus.emit({
    eventType: 'ATTENDANCE_WARNING_5_ABSENT',
    placementId: 'plc-42',
    supervisorId: 'sup-99',
    studentId: 'stu-42',
    studentName: 'Kebede Tesfaye',
    studentIdentifier: 'DBU-2042',
    advisorId: 'men-1',
    date: '2026-12-07',
    status: 'ABSENT',
    totalAbsentDays: 5,
    threshold: 5,
    absenceFailureReached: false,
    absenceStatus: 'WARNING',
    crossedThresholdNow: true,
    occurredAt: '2026-12-07T12:00:00.000Z',
  });

  unsubscribe();

  assert.equal(captured.length, 1);
  assert.equal(captured[0]?.type, 'ABSENCE_THRESHOLD_5');
  assert.equal(captured[0]?.category, 'ATTENDANCE');
  assert.equal(
    captured[0]?.actionUrl,
    '/supervisor/attendance?studentId=stu-42'
  );
});

test('listNotificationsQuerySchema parses category and unreadOnly flags cleanly', () => {
  const parsed = listNotificationsQuerySchema.parse({
    category: 'MESSAGE',
    unreadOnly: 'true',
  });
  assert.equal(parsed.category, 'MESSAGE');
  assert.equal(parsed.unreadOnly, true);

  const parsedStudent = listNotificationsQuerySchema.parse({
    category: 'STUDENT',
    unreadOnly: 'false',
  });
  assert.equal(parsedStudent.category, 'STUDENT');
  assert.equal(parsedStudent.unreadOnly, false);

  assert.equal(
    listNotificationsQuerySchema.safeParse({ category: 'UNKNOWN' }).success,
    false
  );

  // Idempotent when re-parsed after validate() middleware transforms unreadOnly to boolean
  const reparsed = listNotificationsQuerySchema.parse(parsedStudent);
  assert.equal(reparsed.unreadOnly, false);
});
