import {
  MOCK_ATTENDANCE,
  MOCK_EVALUATIONS,
  MOCK_FINAL_REPORTS,
  MOCK_PLACEMENTS,
  MOCK_TASKS,
  recordBelongsToSupervisor,
  type MockAttendanceRecord,
  type MockEvaluationSummaryRecord,
  type MockFinalReportSummaryRecord,
  type MockPlacementRecord,
  type MockTaskRecord,
} from './mock-supervisor.store';

export interface ISupervisorPlacementRepository {
  findPlacementsBySupervisor(supervisorId: string): Promise<MockPlacementRecord[]>;
  findPlacementBySupervisorAndStudent(
    supervisorId: string,
    studentId: string
  ): Promise<MockPlacementRecord | null>;
  findTasksByPlacementIds(placementIds: string[]): Promise<MockTaskRecord[]>;
  findAttendanceByPlacementIds(placementIds: string[]): Promise<MockAttendanceRecord[]>;
  findEvaluationsByPlacementIds(
    placementIds: string[]
  ): Promise<MockEvaluationSummaryRecord[]>;
  findFinalReportsByPlacementIds(
    placementIds: string[]
  ): Promise<MockFinalReportSummaryRecord[]>;
}

export class MockSupervisorPlacementRepository
  implements ISupervisorPlacementRepository
{
  async findPlacementsBySupervisor(
    supervisorId: string
  ): Promise<MockPlacementRecord[]> {
    return MOCK_PLACEMENTS.filter((p) =>
      recordBelongsToSupervisor(p.supervisorId, supervisorId)
    );
  }

  async findPlacementBySupervisorAndStudent(
    supervisorId: string,
    studentId: string
  ): Promise<MockPlacementRecord | null> {
    const match = MOCK_PLACEMENTS.find(
      (p) =>
        p.studentId === studentId &&
        recordBelongsToSupervisor(p.supervisorId, supervisorId)
    );
    return match ?? null;
  }

  async findTasksByPlacementIds(placementIds: string[]): Promise<MockTaskRecord[]> {
    const idSet = new Set(placementIds);
    return MOCK_TASKS.filter((t) => idSet.has(t.placementId));
  }

  async findAttendanceByPlacementIds(
    placementIds: string[]
  ): Promise<MockAttendanceRecord[]> {
    const idSet = new Set(placementIds);
    return MOCK_ATTENDANCE.filter((a) => idSet.has(a.placementId));
  }

  async findEvaluationsByPlacementIds(
    placementIds: string[]
  ): Promise<MockEvaluationSummaryRecord[]> {
    const idSet = new Set(placementIds);
    return MOCK_EVALUATIONS.filter((e) => idSet.has(e.placementId));
  }

  async findFinalReportsByPlacementIds(
    placementIds: string[]
  ): Promise<MockFinalReportSummaryRecord[]> {
    const idSet = new Set(placementIds);
    return MOCK_FINAL_REPORTS.filter((r) => idSet.has(r.placementId));
  }
}

export const supervisorPlacementRepository: ISupervisorPlacementRepository =
  new MockSupervisorPlacementRepository();
