import type { Response } from 'express';

const sseClients = new Map<string, Set<Response>>();
const onlineLastSeen = new Map<string, number>();

const ONLINE_WINDOW_MS = 45_000;

export function sortConversationParticipants(
  firstUserId: string,
  secondUserId: string
): [string, string] {
  return [firstUserId, secondUserId].sort() as [string, string];
}

export function markUserOnline(userId: string): void {
  onlineLastSeen.set(userId, Date.now());
}

export function isUserOnline(userId: string): boolean {
  const lastSeen = onlineLastSeen.get(userId);
  if (!lastSeen) return false;
  return Date.now() - lastSeen <= ONLINE_WINDOW_MS;
}

export function getUserLastSeenIso(userId: string): string | null {
  const lastSeen = onlineLastSeen.get(userId);
  return lastSeen ? new Date(lastSeen).toISOString() : null;
}

export function registerSseClient(userId: string, res: Response): () => void {
  markUserOnline(userId);

  let clients = sseClients.get(userId);
  if (!clients) {
    clients = new Set();
    sseClients.set(userId, clients);
  }
  clients.add(res);

  const heartbeat = setInterval(() => {
    markUserOnline(userId);
    try {
      res.write(
        `event: ping\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`
      );
    } catch {
      clearInterval(heartbeat);
    }
  }, 20_000);

  return () => {
    clearInterval(heartbeat);
    const currentSet = sseClients.get(userId);
    if (currentSet) {
      currentSet.delete(res);
      if (currentSet.size === 0) {
        sseClients.delete(userId);
      }
    }
  };
}

export function emitSseEvent(
  userId: string,
  event: string,
  payload: unknown
): void {
  const clients = sseClients.get(userId);
  if (!clients || clients.size === 0) return;

  const formatted = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    try {
      res.write(formatted);
    } catch {
      clients.delete(res);
    }
  }
}
