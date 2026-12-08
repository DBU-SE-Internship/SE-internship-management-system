import fs from 'node:fs/promises';
import path from 'node:path';

interface NotificationReadStateFile {
  readByMentor: Record<string, string[]>;
}

const STORE_PATH = path.resolve(process.cwd(), 'data/mentor-notifications.json');

let writeLock: Promise<void> = Promise.resolve();

async function ensureStore(): Promise<NotificationReadStateFile> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<NotificationReadStateFile>;
    return {
      readByMentor:
        parsed.readByMentor && typeof parsed.readByMentor === 'object'
          ? parsed.readByMentor
          : {},
    };
  } catch {
    return { readByMentor: {} };
  }
}

async function saveStore(data: NotificationReadStateFile): Promise<void> {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function withWriteLock<T>(task: () => Promise<T>): Promise<T> {
  const next = writeLock.then(task, task);
  writeLock = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export async function getMentorReadNotificationIds(
  mentorId: string
): Promise<Set<string>> {
  const store = await ensureStore();
  return new Set(store.readByMentor[mentorId] ?? []);
}

export async function markMentorNotificationsRead(
  mentorId: string,
  notificationIds: string[]
): Promise<void> {
  if (notificationIds.length === 0) return;

  await withWriteLock(async () => {
    const store = await ensureStore();
    const existing = new Set(store.readByMentor[mentorId] ?? []);
    for (const id of notificationIds) {
      existing.add(id);
    }
    // Keep only the latest 500 IDs per mentor so the JSON file stays bounded.
    store.readByMentor[mentorId] = Array.from(existing).slice(-500);
    await saveStore(store);
  });
}
