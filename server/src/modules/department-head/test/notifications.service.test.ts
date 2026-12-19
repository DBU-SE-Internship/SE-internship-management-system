import assert from 'node:assert/strict';
import test from 'node:test';
import { composeDepartmentHeadNotifications } from '../services/notifications.service';
import type { RawDepartmentHeadNotificationInput } from '../types/notifications.types';

const sources: RawDepartmentHeadNotificationInput[] = [
  {
    id: 'appeal:1',
    type: 'NEW_STUDENT_APPEAL',
    category: 'APPEAL',
    title: 'New Student Appeal',
    message: 'A student submitted an appeal.',
    actionUrl: '/department-head/appeals',
    entityId: 'appeal-1',
    createdAt: '2026-03-01T10:00:00.000Z',
  },
  {
    id: 'placement-run:1:completed',
    type: 'AUTOMATED_PLACEMENT_COMPLETED',
    category: 'PLACEMENT',
    title: 'Automated Placement Completed',
    message: 'Matching completed.',
    actionUrl: '/department-head/placements',
    entityId: 'run-1',
    createdAt: '2026-03-02T10:00:00.000Z',
    forceRead: true,
  },
  {
    id: 'application:1',
    type: 'INTERNSHIP_APPLICATION_SUBMITTED',
    category: 'APPLICATION',
    title: 'New Internship Application',
    message: 'A student applied.',
    actionUrl: '/department-head/placements',
    entityId: 'application-1',
    createdAt: '2026-03-03T10:00:00.000Z',
  },
];

test('composes notifications with newest first and read states applied', () => {
  const feed = composeDepartmentHeadNotifications(sources, {
    readIds: ['appeal:1'],
    readAllBefore: null,
  });

  assert.deepEqual(
    feed.items.map((item) => item.id),
    ['application:1', 'placement-run:1:completed', 'appeal:1']
  );
  assert.equal(feed.items[0].isRead, false);
  assert.equal(feed.items[1].isRead, true);
  assert.equal(feed.items[2].isRead, true);
  assert.equal(feed.unreadCount, 1);
  assert.equal(feed.totalCount, 3);
});

test('applies the read-all cutoff only to notifications created before it', () => {
  const feed = composeDepartmentHeadNotifications(sources, {
    readIds: [],
    readAllBefore: '2026-03-02T12:00:00.000Z',
  });

  assert.equal(feed.items.find((item) => item.id === 'appeal:1')?.isRead, true);
  assert.equal(
    feed.items.find((item) => item.id === 'placement-run:1:completed')?.isRead,
    true
  );
  assert.equal(
    feed.items.find((item) => item.id === 'application:1')?.isRead,
    false
  );
  assert.equal(feed.unreadCount, 1);
});
