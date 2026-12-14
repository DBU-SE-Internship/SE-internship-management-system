import { AppError } from '../../../shared/utils/AppError';
import { ATTENDANCE_POLICY } from './attendance.policy';
import type {
  DbuCriterionKey,
  DbuCriterionScoresDTO,
  DbuOverallSummaryDTO,
  DbuRubricCategoryKey,
  MonthlyAttendanceSnapshotDTO,
  MonthlyEvaluationRecordDTO,
} from '../types/evaluations.types';
import type {
  AttendanceRecord,
  SupervisorTaskRecord,
} from '../types/supervisor.records';

export interface DbuCriterionDefinition {
  key: DbuCriterionKey;
  category: DbuRubricCategoryKey;
  label: string;
  description: string;
  maxWeight: number;
}

export const DBU_EVALUATION_CRITERIA: ReadonlyArray<DbuCriterionDefinition> = [
  // General Performance (25%)
  {
    key: 'ethicalBehavior',
    category: 'GENERAL_PERFORMANCE',
    label: 'Ethical Behavior',
    description:
      'Takes responsibility for personal behavior and makes decisions to the best interest of Company and its stakeholders.',
    maxWeight: 5,
  },
  {
    key: 'reliability',
    category: 'GENERAL_PERFORMANCE',
    label: 'Reliability',
    description: 'Is punctual and does not need to be managed at every step.',
    maxWeight: 5,
  },
  {
    key: 'dedication',
    category: 'GENERAL_PERFORMANCE',
    label: 'Dedication',
    description:
      'Does whatever it takes in time and effort to complete the job.',
    maxWeight: 5,
  },
  {
    key: 'effectiveCommunication',
    category: 'GENERAL_PERFORMANCE',
    label: 'Effective Communication & Teamwork',
    description: 'Effective communication and teamwork skills of the intern.',
    maxWeight: 5,
  },
  {
    key: 'teamCooperation',
    category: 'GENERAL_PERFORMANCE',
    label: 'Team Cooperation',
    description:
      'Works efficiently as a member of a team and cooperates with organizational procedures.',
    maxWeight: 5,
  },
  // Personal Skills (25%)
  {
    key: 'professionalTools',
    category: 'PERSONAL_SKILLS',
    label: 'Professional Tools',
    description:
      'Ability to use professional tools (hardware, software, new Software Development Platforms, etc.).',
    maxWeight: 5,
  },
  {
    key: 'taskCompletion',
    category: 'PERSONAL_SKILLS',
    label: 'Task Completion',
    description: 'Ability to successfully complete a given task.',
    maxWeight: 5,
  },
  {
    key: 'problemSolving',
    category: 'PERSONAL_SKILLS',
    label: 'Problem Solving',
    description:
      'Ability to identify and solve software engineering problems.',
    maxWeight: 5,
  },
  {
    key: 'professionalDevelopment',
    category: 'PERSONAL_SKILLS',
    label: 'Professional Development',
    description: 'Professional development displayed during the internship.',
    maxWeight: 5,
  },
  {
    key: 'innovationAwareness',
    category: 'PERSONAL_SKILLS',
    label: 'Entrepreneurship, Innovation & Sustainability Awareness',
    description:
      'Level of awareness about knowledge, entrepreneurship, innovation, and sustainable development in business practices.',
    maxWeight: 5,
  },
  // Professional Skills (50%)
  {
    key: 'technicalSkills',
    category: 'PROFESSIONAL_SKILLS',
    label: 'Technical Skills',
    description: 'Applied software engineering technical competence.',
    maxWeight: 5,
  },
  {
    key: 'organizationalSkills',
    category: 'PROFESSIONAL_SKILLS',
    label: 'Organizational Skills',
    description: 'Work planning, documentation, and organization skills.',
    maxWeight: 5,
  },
  {
    key: 'timelyProjectDelivery',
    category: 'PROFESSIONAL_SKILLS',
    label: 'Project Completion & Timely Delivery',
    description: 'Project completion and task delivery on time.',
    maxWeight: 15,
  },
  {
    key: 'projectQuality',
    category: 'PROFESSIONAL_SKILLS',
    label: 'Quality of Project',
    description: 'Quality of the project the intern developed.',
    maxWeight: 25,
  },
];

export const EMPTY_DBU_SCORES: DbuCriterionScoresDTO = {
  ethicalBehavior: 0,
  reliability: 0,
  dedication: 0,
  effectiveCommunication: 0,
  teamCooperation: 0,
  professionalTools: 0,
  taskCompletion: 0,
  problemSolving: 0,
  professionalDevelopment: 0,
  innovationAwareness: 0,
  technicalSkills: 0,
  organizationalSkills: 0,
  timelyProjectDelivery: 0,
  projectQuality: 0,
};

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeDbuRubricTotals(scores: DbuCriterionScoresDTO): {
  generalSubtotal: number;
  personalSubtotal: number;
  professionalSubtotal: number;
  totalPercentage: number;
} {
  let generalSubtotal = 0;
  let personalSubtotal = 0;
  let professionalSubtotal = 0;

  for (const def of DBU_EVALUATION_CRITERIA) {
    const val = scores[def.key];
    if (!Number.isFinite(val) || val < 0 || val > def.maxWeight) {
      throw new AppError(
        `${def.label} score must be between 0 and ${def.maxWeight}.`,
        422,
        'VALIDATION_ERROR'
      );
    }

    if (def.category === 'GENERAL_PERFORMANCE') {
      generalSubtotal += val;
    } else if (def.category === 'PERSONAL_SKILLS') {
      personalSubtotal += val;
    } else {
      professionalSubtotal += val;
    }
  }

  const g = roundTwo(generalSubtotal);
  const p = roundTwo(personalSubtotal);
  const prof = roundTwo(professionalSubtotal);

  return {
    generalSubtotal: g,
    personalSubtotal: p,
    professionalSubtotal: prof,
    totalPercentage: roundTwo(g + p + prof),
  };
}

export function buildEmptyMonthlyEvaluations(): MonthlyEvaluationRecordDTO[] {
  return ([1, 2, 3, 4] as const).map((monthNumber) => ({
    monthNumber,
    monthLabel: `Month ${monthNumber}`,
    status: 'NOT_STARTED',
    scores: { ...EMPTY_DBU_SCORES },
    generalSubtotal: 0,
    personalSubtotal: 0,
    professionalSubtotal: 0,
    totalPercentage: 0,
    remark: null,
    updatedAt: null,
    submittedAt: null,
    submittedToHead: false,
    digitalSignature: null,
    pdfFileName: null,
    pdfUrl: null,
    attendanceSnapshot: null,
  }));
}

export function buildMonthlyAttendanceSnapshot(
  placementStartDate: string,
  placementEndDate: string,
  attendances: AttendanceRecord[],
  monthNumber: 1 | 2 | 3 | 4,
  referenceTodayIso?: string
): MonthlyAttendanceSnapshotDTO {
  const attendanceInput = attendances.map((a) => ({
    id: a.id,
    date: a.date,
    status: a.status,
    remark: a.remark,
  }));
  const grid = ATTENDANCE_POLICY.buildDbuMonthlyGrid(
    placementStartDate,
    placementEndDate,
    attendanceInput,
    {
      period: monthNumber,
      referenceTodayIso,
    }
  );
  const overallSummary = ATTENDANCE_POLICY.summarize(attendanceInput);
  const hasPeriodInPlacement = grid.availablePeriods.some(
    (p) => p.periodNumber === monthNumber
  );

  if (!hasPeriodInPlacement) {
    return {
      periodNumber: monthNumber,
      periodStartDate: grid.periodStartDate,
      periodEndDate: grid.periodEndDate,
      isPeriodComplete: false,
      totalPresentInMonth: 0,
      totalAbsentInMonth: 0,
      totalLateInMonth: 0,
      totalExcusedInMonth: 0,
      cumulativeAbsentDays: overallSummary.absentDays,
      absenceStatus: overallSummary.absenceStatus,
      weeks: [],
    };
  }

  return {
    periodNumber: monthNumber,
    periodStartDate: grid.periodStartDate,
    periodEndDate: grid.periodEndDate,
    isPeriodComplete: grid.isPeriodComplete,
    totalPresentInMonth: grid.totalPresentInMonth,
    totalAbsentInMonth: grid.totalAbsentInMonth,
    totalLateInMonth: grid.totalLateInMonth,
    totalExcusedInMonth: grid.totalExcusedInMonth,
    cumulativeAbsentDays: overallSummary.absentDays,
    absenceStatus: overallSummary.absenceStatus,
    weeks: grid.weeks,
  };
}

export function computeTaskAndAttendanceSuggestions(
  tasks: SupervisorTaskRecord[],
  attendances: AttendanceRecord[]
): DbuOverallSummaryDTO['suggestedScores'] {
  const attendanceSummary = ATTENDANCE_POLICY.summarize(
    attendances.map((a) => ({ date: a.date, status: a.status }))
  );
  const reliability =
    attendanceSummary.totalDaysRecorded > 0
      ? roundTwo((attendanceSummary.attendanceRate / 100) * 5)
      : 0;

  const activeTasks = tasks.filter((t) => t.status !== 'CANCELLED');
  const dailyTasks = activeTasks.filter((t) => t.taskType === 'TASK');
  const projectTasks = activeTasks.filter((t) => t.taskType === 'PROJECT');

  const ratioFor = (list: SupervisorTaskRecord[]): number => {
    let max = 0;
    let awarded = 0;
    for (const item of list) {
      max += item.maxScore;
      if (item.status === 'REVIEWED' && item.awardedScore !== null) {
        awarded += item.awardedScore;
      }
    }
    return max > 0 ? Math.min(1, Math.max(0, awarded / max)) : 0;
  };

  const reviewedCount = activeTasks.filter(
    (t) => t.status === 'REVIEWED'
  ).length;
  const completionRatio =
    activeTasks.length > 0 ? reviewedCount / activeTasks.length : 0;
  const deliveryRatio =
    dailyTasks.length > 0 ? ratioFor(dailyTasks) : ratioFor(activeTasks);
  const projectRatio =
    projectTasks.length > 0 ? ratioFor(projectTasks) : ratioFor(activeTasks);

  return {
    reliability,
    taskCompletion: roundTwo(completionRatio * 5),
    timelyProjectDelivery: roundTwo(deliveryRatio * 15),
    projectQuality: roundTwo(projectRatio * 25),
  };
}

export function aggregateDbuMonthlyEvaluations(
  months: MonthlyEvaluationRecordDTO[],
  tasks: SupervisorTaskRecord[],
  attendances: AttendanceRecord[]
): DbuOverallSummaryDTO {
  const started = months.filter((m) => m.status !== 'NOT_STARTED');
  const submitted = months.filter((m) => m.status === 'SUBMITTED');
  const source = submitted.length > 0 ? submitted : started;

  const avg = (selector: (m: MonthlyEvaluationRecordDTO) => number): number => {
    if (source.length === 0) return 0;
    const sum = source.reduce((acc, item) => acc + selector(item), 0);
    return roundTwo(sum / source.length);
  };

  return {
    monthsStartedCount: started.length,
    monthsSubmittedCount: submitted.length,
    generalPerformanceAvg: avg((m) => m.generalSubtotal),
    personalSkillsAvg: avg((m) => m.personalSubtotal),
    professionalSkillsAvg: avg((m) => m.professionalSubtotal),
    overallPercentage: avg((m) => m.totalPercentage),
    suggestedScores: computeTaskAndAttendanceSuggestions(tasks, attendances),
  };
}
