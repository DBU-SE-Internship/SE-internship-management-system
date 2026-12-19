'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface PlacementOption {
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string;
  companyName: string;
  mentorId: string | null;
  mentorName: string;
  supervisorId: string | null;
  supervisorName: string;
}

interface VisitorOption {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface DepartmentVisitItem {
  id: string;
  placementId: string;
  studentName: string;
  studentIdentifier: string;
  companyName: string;
  mentorName: string;
  supervisorName: string;
  externalVisitorName: string | null;
  externalVisitorEmail: string | null;
  scheduledAt: string;
  purpose: string;
  location: string;
  status: string;
}

export default function DepartmentHeadVisitsPage() {
  const [placements, setPlacements] = useState<PlacementOption[]>([]);
  const [visitors, setVisitors] = useState<VisitorOption[]>([]);
  const [visits, setVisits] = useState<DepartmentVisitItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [scheduleScope, setScheduleScope] = useState<'COMPANY' | 'STUDENT'>('COMPANY');
  const [companyName, setCompanyName] = useState('');
  const [placementId, setPlacementId] = useState('');
  const [visitorMode, setVisitorMode] = useState<'STAFF' | 'EXTERNAL'>('STAFF');
  const [visitorId, setVisitorId] = useState('');
  const [externalName, setExternalName] = useState('');
  const [externalEmail, setExternalEmail] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [purpose, setPurpose] = useState('');
  const [location, setLocation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [optRes, visitsRes] = await Promise.all([
        apiClient<{ placements: PlacementOption[]; visitors: VisitorOption[] }>(
          '/department-head/visits/options'
        ),
        apiClient<DepartmentVisitItem[]>('/department-head/visits'),
      ]);
      setPlacements(optRes.data.placements);
      setVisitors(optRes.data.visitors);
      setVisits(visitsRes.data);
      if (!placementId && optRes.data.placements[0]) {
        const first = optRes.data.placements[0];
        setPlacementId(first.placementId);
        setCompanyName(first.companyName);
        setVisitorId(first.mentorId ?? '');
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load visits.');
    }
  }, [placementId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await apiClient('/department-head/visits', {
        method: 'POST',
        body: JSON.stringify({
          placementId: scheduleScope === 'STUDENT' ? placementId : undefined,
          companyName: scheduleScope === 'COMPANY' ? companyName : undefined,
          visitorId: visitorMode === 'STAFF' ? visitorId || undefined : undefined,
          externalVisitorName:
            visitorMode === 'EXTERNAL' ? externalName.trim() : undefined,
          externalVisitorEmail:
            visitorMode === 'EXTERNAL' ? externalEmail.trim() : undefined,
          scheduledAt,
          purpose,
          location,
        }),
      });
      setPurpose('');
      setLocation('');
      setExternalName('');
      setExternalEmail('');
      setShowForm(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to schedule visit.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const companies = Array.from(new Set(placements.map((p) => p.companyName)));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-foreground">Supervision Visits</h1>
        <Button
          type="button"
          size="sm"
          variant={showForm ? 'outline' : 'primary'}
          onClick={() => setShowForm((prev) => !prev)}
        >
          {showForm ? 'Close' : '+ Schedule Visit'}
        </Button>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">
          {error}
        </div>
      )}

      {showForm && (
        <Card className="p-5">
          <form onSubmit={handleSchedule} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Scope
                </label>
                <select
                  value={scheduleScope}
                  onChange={(e) =>
                    setScheduleScope(e.target.value as 'COMPANY' | 'STUDENT')
                  }
                  className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
                >
                  <option value="COMPANY">Per Company</option>
                  <option value="STUDENT">Single Student</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  {scheduleScope === 'COMPANY' ? 'Company' : 'Student'}
                </label>
                {scheduleScope === 'COMPANY' ? (
                  <select
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
                  >
                    {companies.map((cName) => (
                      <option key={cName} value={cName}>
                        {cName}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={placementId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setPlacementId(id);
                      const found = placements.find((p) => p.placementId === id);
                      if (found?.mentorId) setVisitorId(found.mentorId);
                    }}
                    className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
                  >
                    {placements.map((p) => (
                      <option key={p.placementId} value={p.placementId}>
                        {p.studentName} ({p.studentIdentifier}) — {p.companyName}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Visitor Type
                </label>
                <select
                  value={visitorMode}
                  onChange={(e) =>
                    setVisitorMode(e.target.value as 'STAFF' | 'EXTERNAL')
                  }
                  className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
                >
                  <option value="STAFF">Mentor / Staff</option>
                  <option value="EXTERNAL">External Visitor</option>
                </select>
              </div>

              {visitorMode === 'STAFF' ? (
                <div className="lg:col-span-1">
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Visitor
                  </label>
                  <select
                    value={visitorId}
                    onChange={(e) => setVisitorId(e.target.value)}
                    className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
                  >
                    {visitors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      External Name
                    </label>
                    <input
                      type="text"
                      required
                      value={externalName}
                      onChange={(e) => setExternalName(e.target.value)}
                      placeholder="Full name"
                      className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      External Email
                    </label>
                    <input
                      type="email"
                      value={externalEmail}
                      onChange={(e) => setExternalEmail(e.target.value)}
                      placeholder="Optional"
                      className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Location
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Office / Building"
                  className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Purpose
                </label>
                <input
                  type="text"
                  required
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Visit purpose"
                  className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="sm" isLoading={isSubmitting}>
                Save Schedule
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Visitor</th>
                <th className="px-4 py-3">Date &amp; Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {visits.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-muted-foreground"
                  >
                    No supervision visits scheduled.
                  </td>
                </tr>
              ) : (
                visits.map((v) => (
                  <tr key={v.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {v.studentName}
                      <span className="block text-[11px] font-normal text-muted-foreground">
                        {v.studentIdentifier}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {v.companyName}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {v.externalVisitorName
                        ? `${v.externalVisitorName} (External)`
                        : v.mentorName}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(v.scheduledAt).toLocaleString()}
                      <span className="block text-[11px]">{v.location}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{v.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {v.status === 'SCHEDULED' && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            await apiClient(`/department-head/visits/${v.id}/cancel`, {
                              method: 'PATCH',
                            });
                            await loadAll();
                          }}
                        >
                          Cancel
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
