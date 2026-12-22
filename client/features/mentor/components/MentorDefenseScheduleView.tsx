'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { fetchMentorDefenseSchedule } from '../api/mentor.api';
import type { MentorDefenseRoomAssignment } from '../types/mentor.types';

function formatTimeRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '';
  const opts: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
  };
  return `${start.toLocaleTimeString([], opts)} – ${end.toLocaleTimeString([], opts)}`;
}

export function MentorDefenseScheduleView() {
  const [rooms, setRooms] = useState<MentorDefenseRoomAssignment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSchedule = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await fetchMentorDefenseSchedule();
      setRooms(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load defense schedule.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Defense Schedule
          </h1>
          <p className="text-sm text-muted-foreground">
            Defense committee rooms and student presentation slots assigned to you.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void loadSchedule()}
        >
          Refresh
        </Button>
      </div>

      {error && (
        <Card className="border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </Card>
      )}

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          Loading defense schedule...
        </Card>
      ) : rooms.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            No defense committee assignments yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            When the Department Head assigns you to a defense panel room, your
            schedule and student slots will appear here.
          </p>
        </Card>
      ) : (
        <div className="space-y-5">
          {rooms.map((room) => (
            <Card
              key={room.panelMemberId}
              className="overflow-hidden border border-border bg-card shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/30 px-5 py-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-foreground">
                      {room.roomName}
                    </h2>
                    <Badge variant="outline">{room.panelRole}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {room.buildingLocation} &middot;{' '}
                    {new Date(room.date).toLocaleDateString(undefined, {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}{' '}
                    &middot; {room.sessionWindow}
                  </p>
                </div>

                <Badge variant="secondary">
                  {room.schedules.length} Student
                  {room.schedules.length === 1 ? '' : 's'}
                </Badge>
              </div>

              {room.schedules.length === 0 ? (
                <p className="p-5 text-xs text-muted-foreground">
                  No student defense slots scheduled in this room yet.
                </p>
              ) : (
                <div className="divide-y divide-border/60">
                  {room.schedules.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex flex-col justify-between gap-3 px-5 py-3.5 transition hover:bg-muted/30 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {slot.studentName}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            ({slot.studentIdentifier})
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {slot.projectTitle}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <span className="text-xs font-medium text-foreground">
                          {formatTimeRange(
                            slot.scheduledStartTime,
                            slot.scheduledEndTime
                          )}
                        </span>
                        <Badge
                          variant={
                            slot.status === 'COMPLETED' ? 'secondary' : 'outline'
                          }
                        >
                          {slot.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
