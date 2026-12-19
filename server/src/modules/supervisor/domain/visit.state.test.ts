import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../../../shared/utils/AppError';
import {
  deleteMessageSchema,
  forwardMessageSchema,
  sendMessageSchema,
} from '../validations/messages.validation';
import { respondToVisitSchema } from '../validations/visits.validation';
import { sortConversationParticipants } from './chat.realtime';
import { VISIT_STATE_POLICY } from './visit.state';

test('VISIT_STATE_POLICY permits response on SCHEDULED and RESCHEDULE_REQUESTED only', () => {
  assert.equal(VISIT_STATE_POLICY.canRespond('SCHEDULED'), true);
  assert.equal(VISIT_STATE_POLICY.canRespond('RESCHEDULE_REQUESTED'), true);
  assert.equal(VISIT_STATE_POLICY.canRespond('CONFIRMED'), false);
  assert.equal(VISIT_STATE_POLICY.canRespond('COMPLETED'), false);
  assert.equal(VISIT_STATE_POLICY.canRespond('CANCELLED'), false);

  assert.throws(
    () => VISIT_STATE_POLICY.assertRespondable('COMPLETED'),
    (err: unknown) => err instanceof AppError && err.statusCode === 409
  );
  assert.throws(
    () => VISIT_STATE_POLICY.assertRespondable('CANCELLED'),
    (err: unknown) => err instanceof AppError && err.statusCode === 409
  );
});

test('VISIT_STATE_POLICY validates confirm and future reschedule decisions', () => {
  const now = new Date('2026-12-07T10:00:00.000Z');

  const confirmed = VISIT_STATE_POLICY.validateDecision(
    { decision: 'CONFIRMED', supervisorNote: '  Ask for visitor pass at gate.  ' },
    now
  );
  assert.equal(confirmed.status, 'CONFIRMED');
  assert.equal(confirmed.supervisorNote, 'Ask for visitor pass at gate.');
  assert.equal(confirmed.proposedRescheduleAt, null);

  assert.throws(
    () =>
      VISIT_STATE_POLICY.validateDecision(
        {
          decision: 'RESCHEDULE_REQUESTED',
          proposedRescheduleAt: '2026-12-07T09:00:00.000Z',
        },
        now
      ),
    (err: unknown) => err instanceof AppError && err.statusCode === 422
  );

  const rescheduled = VISIT_STATE_POLICY.validateDecision(
    {
      decision: 'RESCHEDULE_REQUESTED',
      proposedRescheduleAt: '2026-12-08T14:30:00.000Z',
      supervisorNote: 'Morning demo conflicts with sprint review.',
    },
    now
  );
  assert.equal(rescheduled.status, 'RESCHEDULE_REQUESTED');
  assert.equal(
    rescheduled.proposedRescheduleAt?.toISOString(),
    '2026-12-08T14:30:00.000Z'
  );
});

test('respondToVisitSchema requires proposedRescheduleAt for RESCHEDULE_REQUESTED', () => {
  const missingDate = respondToVisitSchema.safeParse({
    decision: 'RESCHEDULE_REQUESTED',
    supervisorNote: 'Cannot make it today',
  });
  assert.equal(missingDate.success, false);

  const validConfirm = respondToVisitSchema.safeParse({
    decision: 'CONFIRMED',
  });
  assert.equal(validConfirm.success, true);
});

test('sortConversationParticipants orders participant pairs symmetrically with Mentor module', () => {
  assert.deepEqual(
    sortConversationParticipants('user-sup-2', 'user-mentor-1'),
    sortConversationParticipants('user-mentor-1', 'user-sup-2')
  );
  assert.deepEqual(
    sortConversationParticipants('usr_z', 'usr_a'),
    ['usr_a', 'usr_z']
  );
});

test('messaging validation schemas enforce content/attachment, delete scope, and forward target', () => {
  assert.equal(sendMessageSchema.safeParse({ content: '' }).success, false);
  assert.equal(
    sendMessageSchema.safeParse({
      content: '',
      attachmentUrl: '/api/supervisor/messages/attachments/1700-report.pdf',
      attachmentName: 'report.pdf',
    }).success,
    true
  );
  assert.equal(deleteMessageSchema.safeParse({ scope: 'FOR_BOTH' }).success, true);
  assert.equal(forwardMessageSchema.safeParse({ targetPeerId: '' }).success, false);
});
