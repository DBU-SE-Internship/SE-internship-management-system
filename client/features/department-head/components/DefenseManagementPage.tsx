'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Alert } from '@/components/feedback/alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageLoader } from '@/components/feedback/loading-spinner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { cn, formatDate } from '@/lib/utils';
import {
  assignDefensePanel,
  createDefenseRoom,
  createDefenseSchedule,
  createExternalEvaluator,
  createRubricCriterion,
  fetchConsolidatedDefenseScores,
  fetchDefenseRooms,
  fetchDefenseRubric,
  fetchEligibleEvaluators,
  toggleRubricCriterion,
  unlockDefenseEvaluation,
  updateEvaluatorLifecycle,
} from '../api/defense-management.api';
import { fetchDepartmentHeadStudents } from '../api/student-management.api';
import type {
  ConsolidatedDefenseScore,
  DefensePanelRole,
  DefenseRoomItem,
  DefenseRubricCriterion,
  EligibleEvaluator,
  ProvisionedExternalEvaluator,
} from '../types/defense-management.types';
import type { DepartmentHeadStudent } from '../types/student-management.types';
import { PhoneNumberInput } from './PhoneNumberInput';

type DefenseTab = 'ROOMS' | 'SCHEDULES' | 'EVALUATORS' | 'RUBRIC';

const TITLE_OPTIONS = [
  { value: 'Dr', label: 'Dr.' },
  { value: 'Prof', label: 'Prof.' },
  { value: 'Mr', label: 'Mr.' },
  { value: 'Ms', label: 'Ms.' },
  { value: 'Mrs', label: 'Mrs.' },
];

const PANEL_ROLE_OPTIONS = [
  { value: 'CHAIR', label: 'Chair' },
  { value: 'MEMBER', label: 'Member' },
  { value: 'SECRETARY', label: 'Secretary' },
];

export function DefenseManagementPage() {
  const [activeTab, setActiveTab] = useState<DefenseTab>('ROOMS');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [rooms, setRooms] = useState<DefenseRoomItem[]>([]);
  const [evaluators, setEvaluators] = useState<EligibleEvaluator[]>([]);
  const [students, setStudents] = useState<DepartmentHeadStudent[]>([]);
  const [rubric, setRubric] = useState<DefenseRubricCriterion[]>([]);
  const [scores, setScores] = useState<ConsolidatedDefenseScore[]>([]);

  // Room creation state
  const [roomName, setRoomName] = useState('');
  const [buildingLocation, setBuildingLocation] = useState('');
  const [roomDate, setRoomDate] = useState('');
  const [sessionWindow, setSessionWindow] = useState('');
  const [submittingRoom, setSubmittingRoom] = useState(false);

  // Panel assignment state
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [panelSelections, setPanelSelections] = useState<
    Array<{ userId: string; panelRole: DefensePanelRole; accessExpiresAt: string }>
  >([]);
  const [submittingPanel, setSubmittingPanel] = useState(false);

  // External evaluator modal/inline state
  const [showExternalForm, setShowExternalForm] = useState(false);
  const [extTitle, setExtTitle] = useState<'Dr' | 'Prof' | 'Mr' | 'Ms' | 'Mrs'>('Dr');
  const [extFirstName, setExtFirstName] = useState('');
  const [extMiddleName, setExtMiddleName] = useState('');
  const [extLastName, setExtLastName] = useState('');
  const [extEmail, setExtEmail] = useState('');
  const [extPhone, setExtPhone] = useState('');
  const [extExpiresAt, setExtExpiresAt] = useState('');
  const [submittingExternal, setSubmittingExternal] = useState(false);
  const [provisionedExternal, setProvisionedExternal] =
    useState<ProvisionedExternalEvaluator | null>(null);
  const [copiedPassword, setCopiedPassword] = useState(false);

  // Schedule creation state
  const [schedRoomId, setSchedRoomId] = useState('');
  const [schedStudentId, setSchedStudentId] = useState('');
  const [schedProjectTitle, setSchedProjectTitle] = useState('');
  const [schedStart, setSchedStart] = useState('');
  const [schedEnd, setSchedEnd] = useState('');
  const [submittingSchedule, setSubmittingSchedule] = useState(false);

  // Rubric creation state
  const [critName, setCritName] = useState('');
  const [critDesc, setCritDesc] = useState('');
  const [critMaxScore, setCritMaxScore] = useState('25');
  const [submittingCriterion, setSubmittingCriterion] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [roomsData, evalData, studentsData, rubricData, scoresData] =
        await Promise.all([
          fetchDefenseRooms(),
          fetchEligibleEvaluators(),
          fetchDepartmentHeadStudents({
            page: 1,
            limit: 100,
            mentorAssignmentStatus: 'ALL',
          }),
          fetchDefenseRubric(),
          fetchConsolidatedDefenseScores(),
        ]);
      setRooms(roomsData);
      setEvaluators(evalData);
      setStudents(studentsData.items);
      setRubric(rubricData);
      setScores(scoresData);
      setSchedRoomId((prev) => prev || (roomsData[0]?.id ?? ''));
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to load defense management data.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchDefenseRooms(),
      fetchEligibleEvaluators(),
      fetchDepartmentHeadStudents({
        page: 1,
        limit: 100,
        mentorAssignmentStatus: 'ALL',
      }),
      fetchDefenseRubric(),
      fetchConsolidatedDefenseScores(),
    ])
      .then(([roomsData, evalData, studentsData, rubricData, scoresData]) => {
        if (!active) return;
        setRooms(roomsData);
        setEvaluators(evalData);
        setStudents(studentsData.items);
        setRubric(rubricData);
        setScores(scoresData);
        setSchedRoomId((prev) => prev || (roomsData[0]?.id ?? ''));
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load defense management data.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function openPanelEditor(room: DefenseRoomItem) {
    setEditingRoomId(room.id);
    setPanelSelections(
      room.panelMembers.map((pm) => ({
        userId: pm.userId,
        panelRole: pm.panelRole,
        accessExpiresAt: pm.accessExpiresAt ? pm.accessExpiresAt.slice(0, 16) : '',
      }))
    );
  }

  function toggleEvaluatorInPanel(userId: string) {
    setPanelSelections((prev) => {
      const exists = prev.some((m) => m.userId === userId);
      if (exists) {
        return prev.filter((m) => m.userId !== userId);
      }
      return [...prev, { userId, panelRole: 'MEMBER', accessExpiresAt: '' }];
    });
  }

  async function handleCreateRoom(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSubmittingRoom(true);
    try {
      await createDefenseRoom({
        name: roomName,
        buildingLocation,
        date: new Date(roomDate).toISOString(),
        sessionWindow,
      });
      setRoomName('');
      setBuildingLocation('');
      setRoomDate('');
      setSessionWindow('');
      setFeedback('Defense room created.');
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create defense room.');
    } finally {
      setSubmittingRoom(false);
    }
  }

  async function handleSavePanel(roomId: string) {
    setError(null);
    setFeedback(null);
    setSubmittingPanel(true);
    try {
      await assignDefensePanel(roomId, {
        members: panelSelections.map((m) => ({
          userId: m.userId,
          panelRole: m.panelRole,
          accessExpiresAt: m.accessExpiresAt
            ? new Date(m.accessExpiresAt).toISOString()
            : null,
        })),
      });
      setEditingRoomId(null);
      setFeedback('Defense panel updated.');
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to assign defense panel.');
    } finally {
      setSubmittingPanel(false);
    }
  }

  async function handleCreateExternal(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSubmittingExternal(true);
    try {
      const res = await createExternalEvaluator({
        title: extTitle,
        firstName: extFirstName,
        middleName: extMiddleName,
        lastName: extLastName,
        email: extEmail,
        phoneNumber: extPhone || undefined,
        accessExpiresAt: extExpiresAt ? new Date(extExpiresAt).toISOString() : null,
      });
      setProvisionedExternal(res.data);
      setExtFirstName('');
      setExtMiddleName('');
      setExtLastName('');
      setExtEmail('');
      setExtPhone('');
      setExtExpiresAt('');
      setShowExternalForm(false);
      await loadAll();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to provision external evaluator.'
      );
    } finally {
      setSubmittingExternal(false);
    }
  }

  async function handleCreateSchedule(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSubmittingSchedule(true);
    try {
      await createDefenseSchedule({
        roomId: schedRoomId,
        studentId: schedStudentId,
        projectTitle: schedProjectTitle,
        scheduledStartTime: new Date(schedStart).toISOString(),
        scheduledEndTime: new Date(schedEnd).toISOString(),
      });
      setSchedStudentId('');
      setSchedProjectTitle('');
      setSchedStart('');
      setSchedEnd('');
      setFeedback('Candidate defense scheduled.');
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create schedule.');
    } finally {
      setSubmittingSchedule(false);
    }
  }

  async function handleCreateCriterion(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSubmittingCriterion(true);
    try {
      await createRubricCriterion({
        name: critName,
        description: critDesc,
        maxScore: Number(critMaxScore),
        displayOrder: rubric.length,
      });
      setCritName('');
      setCritDesc('');
      setCritMaxScore('25');
      setFeedback('Rubric criterion added.');
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add criterion.');
    } finally {
      setSubmittingCriterion(false);
    }
  }

  async function handleCopyTempPassword() {
    if (!provisionedExternal?.temporaryPassword) return;
    await navigator.clipboard.writeText(provisionedExternal.temporaryPassword);
    setCopiedPassword(true);
    setTimeout(() => setCopiedPassword(false), 2000);
  }

  if (loading) {
    return <PageLoader message="Loading defense management..." />;
  }

  const externalEvaluators = evaluators.filter(
    (e) => e.role === 'DEFENSE_COMMITTEE'
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Defense Committee Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Create defense rooms, assign mentors and external evaluators, schedule
            candidates, and configure scoring rubrics.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={() => {
            setActiveTab('ROOMS');
            setShowExternalForm((prev) => !prev);
          }}
        >
          + Add External Member
        </Button>
      </div>

      {error && (
        <Alert variant="error" title="Action failed">
          {error}
        </Alert>
      )}
      {feedback && (
        <Alert variant="success" title="Success">
          {feedback}
        </Alert>
      )}

      {provisionedExternal && (
        <Alert variant="success" title="External Defense Committee Member Provisioned">
          <div className="flex flex-col gap-2">
            <p>
              <strong>{provisionedExternal.name}</strong> ({provisionedExternal.email})
              can now be assigned to any defense room.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium">Temporary Password:</span>
              <code className="rounded border border-border bg-background px-2 py-0.5 font-mono text-xs font-semibold">
                {provisionedExternal.temporaryPassword}
              </code>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyTempPassword}
              >
                {copiedPassword ? 'Copied!' : 'Copy'}
              </Button>
            </div>
          </div>
        </Alert>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {(
          [
            { id: 'ROOMS', label: 'Rooms & Panels' },
            { id: 'SCHEDULES', label: 'Candidate Schedules' },
            { id: 'EVALUATORS', label: 'External Evaluators' },
            { id: 'RUBRIC', label: 'Rubric & Scores' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'rounded-md px-4 py-2 text-sm font-medium transition-colors',
              activeTab === tab.id
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Add External Member Drawer */}
      {showExternalForm && (
        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle className="text-base">
              Add External Defense Committee Member
            </CardTitle>
            <CardDescription>
              Provisions a Defense Committee account for a non-mentor lecturer or
              external examiner with an optional lifecycle expiration date.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCreateExternal}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <Select
                label="Title"
                required
                options={TITLE_OPTIONS}
                value={extTitle}
                onChange={(e) =>
                  setExtTitle(
                    e.target.value as 'Dr' | 'Prof' | 'Mr' | 'Ms' | 'Mrs'
                  )
                }
              />
              <Input
                label="Email Address"
                type="email"
                required
                placeholder="examiner@dbu.edu.et"
                value={extEmail}
                onChange={(e) => setExtEmail(e.target.value)}
              />
              <Input
                label="First Name"
                required
                placeholder="Abebe"
                value={extFirstName}
                onChange={(e) => setExtFirstName(e.target.value)}
              />
              <Input
                label="Middle Name"
                required
                placeholder="Kebede"
                value={extMiddleName}
                onChange={(e) => setExtMiddleName(e.target.value)}
              />
              <Input
                label="Last Name"
                required
                placeholder="Alemu"
                value={extLastName}
                onChange={(e) => setExtLastName(e.target.value)}
              />
              <PhoneNumberInput
                value={extPhone}
                onChange={(e) => setExtPhone(e.target.value)}
              />
              <Input
                label="Access Lifecycle End (Optional)"
                type="datetime-local"
                hint="Account automatically expires after this date/time."
                value={extExpiresAt}
                onChange={(e) => setExtExpiresAt(e.target.value)}
              />
              <div className="flex items-end justify-end gap-2 sm:col-span-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowExternalForm(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={submittingExternal}
                >
                  Create External Evaluator
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* TAB 1: ROOMS & PANELS */}
      {activeTab === 'ROOMS' && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Create Defense Room</CardTitle>
              <CardDescription>
                Define a physical or virtual defense room and session window.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleCreateRoom}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                <Input
                  label="Room Name"
                  required
                  placeholder="Lab 3 / Hall B"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                />
                <Input
                  label="Building / Location"
                  required
                  placeholder="Engineering Block B"
                  value={buildingLocation}
                  onChange={(e) => setBuildingLocation(e.target.value)}
                />
                <Input
                  label="Defense Date"
                  type="date"
                  required
                  value={roomDate}
                  onChange={(e) => setRoomDate(e.target.value)}
                />
                <Input
                  label="Session Window"
                  required
                  placeholder="Morning (08:30 - 12:30)"
                  value={sessionWindow}
                  onChange={(e) => setSessionWindow(e.target.value)}
                />
                <div className="flex justify-end sm:col-span-2 lg:col-span-4">
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={submittingRoom}
                  >
                    Create Room
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {rooms.length === 0 ? (
            <EmptyState
              title="No defense rooms yet"
              description="Create a defense room above to start assigning committee panels."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {rooms.map((room) => (
                <Card key={room.id}>
                  <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle className="text-base">
                        {room.name} · {room.buildingLocation}
                      </CardTitle>
                      <CardDescription>
                        {formatDate(room.date)} · {room.sessionWindow} ·{' '}
                        {room.schedules.length} candidate(s) scheduled
                      </CardDescription>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        editingRoomId === room.id
                          ? setEditingRoomId(null)
                          : openPanelEditor(room)
                      }
                    >
                      {editingRoomId === room.id ? 'Close Editor' : 'Assign Panel'}
                    </Button>
                  </CardHeader>

                  <CardContent className="flex flex-col gap-4">
                    <div className="flex flex-wrap gap-2">
                      {room.panelMembers.length === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          No panel members assigned yet.
                        </span>
                      ) : (
                        room.panelMembers.map((pm) => (
                          <Badge
                            key={pm.id}
                            variant={
                              pm.user.role === 'DEFENSE_COMMITTEE'
                                ? 'secondary'
                                : 'primary'
                            }
                          >
                            {pm.user.name} ({pm.panelRole})
                          </Badge>
                        ))
                      )}
                    </div>

                    {editingRoomId === room.id && (
                      <div className="rounded-lg border border-border bg-muted/30 p-4">
                        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Select Panelists (Mentors &amp; External Evaluators)
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {evaluators.map((ev) => {
                            const selected = panelSelections.find(
                              (m) => m.userId === ev.id
                            );
                            const disabled =
                              ev.status === 'INACTIVE' || ev.isExpired;
                            return (
                              <div
                                key={ev.id}
                                className={cn(
                                  'flex flex-col gap-2 rounded-md border border-border bg-background p-3',
                                  disabled && 'opacity-50'
                                )}
                              >
                                <label className="flex cursor-pointer items-center justify-between gap-2">
                                  <span className="flex items-center gap-2 text-sm font-medium">
                                    <input
                                      type="checkbox"
                                      disabled={disabled}
                                      checked={Boolean(selected)}
                                      onChange={() =>
                                        toggleEvaluatorInPanel(ev.id)
                                      }
                                      className="h-4 w-4 accent-primary"
                                    />
                                    <span>{ev.name}</span>
                                  </span>
                                  <Badge
                                    variant={
                                      ev.role === 'DEFENSE_COMMITTEE'
                                        ? 'secondary'
                                        : 'outline'
                                    }
                                  >
                                    {ev.role === 'DEFENSE_COMMITTEE'
                                      ? 'External'
                                      : 'Mentor'}
                                  </Badge>
                                </label>

                                {selected && (
                                  <div className="grid grid-cols-2 gap-2 pl-6">
                                    <Select
                                      options={PANEL_ROLE_OPTIONS}
                                      value={selected.panelRole}
                                      onChange={(e) => {
                                        const role = e.target
                                          .value as DefensePanelRole;
                                        setPanelSelections((prev) =>
                                          prev.map((m) =>
                                            m.userId === ev.id
                                              ? { ...m, panelRole: role }
                                              : m
                                          )
                                        );
                                      }}
                                    />
                                    <Input
                                      type="datetime-local"
                                      value={selected.accessExpiresAt}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setPanelSelections((prev) =>
                                          prev.map((m) =>
                                            m.userId === ev.id
                                              ? { ...m, accessExpiresAt: val }
                                              : m
                                          )
                                        );
                                      }}
                                    />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        <div className="mt-4 flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingRoomId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            isLoading={submittingPanel}
                            disabled={panelSelections.length === 0}
                            onClick={() => handleSavePanel(room.id)}
                          >
                            Save Panel
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CANDIDATE SCHEDULES */}
      {activeTab === 'SCHEDULES' && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Schedule Candidate Defense</CardTitle>
              <CardDescription>
                Assign a student to a room and time slot. Overlapping slots and
                rooms where the student&apos;s mentor is on the panel are blocked.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleCreateSchedule}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <Select
                  label="Defense Room"
                  required
                  options={rooms.map((r) => ({
                    value: r.id,
                    label: `${r.name} (${formatDate(r.date)})`,
                  }))}
                  placeholder="Select room"
                  value={schedRoomId}
                  onChange={(e) => setSchedRoomId(e.target.value)}
                />
                <Select
                  label="Student"
                  required
                  options={students.map((s) => ({
                    value: s.id,
                    label: `${s.fullName} (${s.studentId})`,
                  }))}
                  placeholder="Select student"
                  value={schedStudentId}
                  onChange={(e) => setSchedStudentId(e.target.value)}
                />
                <Input
                  label="Project / Internship Title"
                  required
                  placeholder="Automated Inventory Management System"
                  value={schedProjectTitle}
                  onChange={(e) => setSchedProjectTitle(e.target.value)}
                  className="sm:col-span-2"
                />
                <Input
                  label="Start Time"
                  type="datetime-local"
                  required
                  value={schedStart}
                  onChange={(e) => setSchedStart(e.target.value)}
                />
                <Input
                  label="End Time"
                  type="datetime-local"
                  required
                  value={schedEnd}
                  onChange={(e) => setSchedEnd(e.target.value)}
                />
                <div className="flex justify-end sm:col-span-2">
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={submittingSchedule}
                  >
                    Schedule Defense
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4">
            {rooms.map((room) => (
              <Card key={room.id}>
                <CardHeader>
                  <CardTitle className="text-base">
                    {room.name} — Timetable
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {room.schedules.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No candidates scheduled in this room yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-border">
                      {room.schedules.map((s) => (
                        <div
                          key={s.id}
                          className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <p className="text-sm font-semibold text-foreground">
                              {s.student.name} ({s.student.identifier})
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {s.projectTitle}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              {new Date(s.scheduledStartTime).toLocaleTimeString(
                                [],
                                { hour: '2-digit', minute: '2-digit' }
                              )}{' '}
                              –{' '}
                              {new Date(s.scheduledEndTime).toLocaleTimeString(
                                [],
                                { hour: '2-digit', minute: '2-digit' }
                              )}
                            </span>
                            <Badge variant="outline">{s.status}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: EXTERNAL EVALUATORS LIFECYCLE */}
      {activeTab === 'EVALUATORS' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              External Defense Committee Accounts
            </CardTitle>
            <CardDescription>
              Manage lifecycle status and expiration dates for non-mentor
              evaluators.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {externalEvaluators.length === 0 ? (
              <EmptyState
                title="No external evaluators added"
                description="Use '+ Add External Member' to provision an external or non-mentor evaluator."
              />
            ) : (
              <div className="divide-y divide-border">
                {externalEvaluators.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {ev.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {ev.email} ·{' '}
                        {ev.accessExpiresAt
                          ? `Expires ${formatDate(ev.accessExpiresAt)}`
                          : 'No expiry set'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          ev.status === 'INACTIVE' || ev.isExpired
                            ? 'destructive'
                            : 'primary'
                        }
                      >
                        {ev.isExpired ? 'EXPIRED' : ev.status}
                      </Badge>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          await updateEvaluatorLifecycle(ev.id, {
                            status:
                              ev.status === 'INACTIVE' ? 'ACTIVE' : 'INACTIVE',
                          });
                          await loadAll();
                        }}
                      >
                        {ev.status === 'INACTIVE' ? 'Reactivate' : 'Deactivate'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 4: RUBRIC & CONSOLIDATED SCORES */}
      {activeTab === 'RUBRIC' && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Department Evaluation Rubric
              </CardTitle>
              <CardDescription>
                Configure standardized scoring criteria used by defense panels.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <form
                onSubmit={handleCreateCriterion}
                className="grid grid-cols-1 gap-4 sm:grid-cols-3"
              >
                <Input
                  label="Criterion Name"
                  required
                  placeholder="Technical Implementation"
                  value={critName}
                  onChange={(e) => setCritName(e.target.value)}
                />
                <Input
                  label="Description"
                  required
                  placeholder="Code quality, architecture, and demo"
                  value={critDesc}
                  onChange={(e) => setCritDesc(e.target.value)}
                />
                <Input
                  label="Max Score"
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={critMaxScore}
                  onChange={(e) => setCritMaxScore(e.target.value)}
                />
                <div className="flex justify-end sm:col-span-3">
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={submittingCriterion}
                  >
                    Add Criterion
                  </Button>
                </div>
              </form>

              <div className="divide-y divide-border">
                {rubric.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {c.name} ({c.maxScore} pts)
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {c.description}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        await toggleRubricCriterion(c.id, !c.isActive);
                        await loadAll();
                      }}
                    >
                      {c.isActive ? 'Active (Disable)' : 'Disabled (Enable)'}
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Consolidated Defense Scores
              </CardTitle>
            </CardHeader>
            <CardContent>
              {scores.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No defense evaluations submitted yet.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {scores.map((sc) => (
                    <div
                      key={sc.id}
                      className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {sc.student.name} ({sc.student.identifier}) —{' '}
                          {sc.totalScore} pts
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Evaluated by {sc.evaluator.name} · {sc.room.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={sc.isFinalized ? 'primary' : 'outline'}>
                          {sc.isFinalized ? 'Finalized' : 'Draft'}
                        </Badge>
                        {sc.isFinalized && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              await unlockDefenseEvaluation(sc.id);
                              await loadAll();
                            }}
                          >
                            Unlock
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
