import type {
  PlacementEligibilityStatus,
  PlacementMatchingApplicationInput,
  PlacementMatchingApplicationResult,
  PlacementMatchingConfiguration,
  PlacementMatchingInput,
  PlacementMatchingOpportunityInput,
  PlacementMatchingOpportunityResult,
  PlacementMatchingRunResult,
  PlacementMatchingScore,
} from './placement-matching.types';
import { DEFAULT_PLACEMENT_MATCHING_CONFIGURATION } from './placement-matching.types';

interface EvaluatedApplication {
  input: PlacementMatchingApplicationInput;
  result: PlacementMatchingApplicationResult;
}

interface LexicographicCost {
  preferenceRank: number;
  scorePenalty: number;
}

interface FlowEdge {
  to: number;
  reverseEdgeIndex: number;
  capacity: number;
  cost: LexicographicCost;
  candidateId?: string;
}

interface FlowQueueEntry {
  node: number;
  distance: LexicographicCost;
}

interface ApplicationFlowEdge {
  from: number;
  edgeIndex: number;
}

interface PreparedOpportunity {
  input: PlacementMatchingOpportunityInput;
  result: PlacementMatchingOpportunityResult;
  blocked: boolean;
}

const EMPTY_COST: LexicographicCost = {
  preferenceRank: 0,
  scorePenalty: 0,
};

function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function normalizeSkills(skills: string[]): string[] {
  return [...new Set(skills.map(normalizeText).filter((skill) => skill.length > 0))];
}

function validateConfiguration(
  configuration: PlacementMatchingConfiguration
): void {
  const weights = [
    configuration.weights.gpa,
    configuration.weights.skills,
    configuration.weights.location,
  ];
  if (
    !Number.isFinite(configuration.gpaScaleMaximum) ||
    configuration.gpaScaleMaximum <= 0 ||
    weights.some((weight) => !Number.isFinite(weight) || weight < 0) ||
    Math.abs(weights.reduce((total, weight) => total + weight, 0) - 1) > 1e-9
  ) {
    throw new Error('Placement matching scoring configuration is invalid.');
  }
}

function calculateScore(
  application: PlacementMatchingApplicationInput,
  opportunity: PlacementMatchingOpportunityInput | undefined,
  configuration: PlacementMatchingConfiguration
): PlacementMatchingScore {
  const unavailableCriteria: string[] = [];
  let gpaScore: number | null = null;
  let skillMatchScore: number | null = null;
  let locationMatchScore: number | null = null;

  const cgpa = application.student.cgpa;
  if (
    cgpa !== null &&
    Number.isFinite(cgpa) &&
    cgpa >= 0 &&
    cgpa <= configuration.gpaScaleMaximum
  ) {
    gpaScore = (cgpa / configuration.gpaScaleMaximum) * 100;
  } else {
    unavailableCriteria.push(
      cgpa === null ? 'CGPA_NOT_RECORDED' : 'CGPA_OUTSIDE_VERIFIED_SCALE'
    );
  }

  if (opportunity) {
    const requiredSkills = normalizeSkills(opportunity.requiredSkills);
    if (requiredSkills.length === 0) {
      unavailableCriteria.push('OPPORTUNITY_REQUIRED_SKILLS_NOT_RECORDED');
      skillMatchScore = 0;
    } else {
      const studentSkills = new Set(normalizeSkills(application.skills));
      const matchingSkills = requiredSkills.filter((skill) =>
        studentSkills.has(skill)
      );
      skillMatchScore = (matchingSkills.length / requiredSkills.length) * 100;
      if (studentSkills.size === 0) {
        unavailableCriteria.push('STUDENT_SKILLS_NOT_RECORDED');
      }
    }

    const studentLocation = normalizeText(application.preferredLocation);
    const opportunityLocation = normalizeText(opportunity.location);
    if (!studentLocation || !opportunityLocation) {
      unavailableCriteria.push('LOCATION_NOT_RECORDED');
      locationMatchScore = 0;
    } else {
      locationMatchScore =
        studentLocation === opportunityLocation ? 100 : 0;
    }
  } else {
    unavailableCriteria.push('OPPORTUNITY_NOT_AVAILABLE');
    if (application.status === 'NOT_SUBMITTED') {
      skillMatchScore = 0;
      locationMatchScore = 0;
    }
  }

  if (gpaScore === null) {
    return {
      gpaScore,
      skillMatchScore,
      locationMatchScore,
      finalScore: null,
      unavailableCriteria,
    };
  }

  if (application.status === 'NOT_SUBMITTED') {
    return {
      gpaScore,
      skillMatchScore: 0,
      locationMatchScore: 0,
      finalScore: 0,
      unavailableCriteria,
    };
  }

  if (skillMatchScore === null || locationMatchScore === null) {
    return {
      gpaScore,
      skillMatchScore,
      locationMatchScore,
      finalScore: null,
      unavailableCriteria,
    };
  }

  const finalScore =
    gpaScore * configuration.weights.gpa +
    skillMatchScore * configuration.weights.skills +
    locationMatchScore * configuration.weights.location;
  return {
    gpaScore,
    skillMatchScore,
    locationMatchScore,
    finalScore: Math.round(finalScore * 1_000_000) / 1_000_000,
    unavailableCriteria,
  };
}

function applicationOpportunity(
  opportunity: PlacementMatchingOpportunityInput | undefined
) {
  if (!opportunity) return null;
  return {
    capacityId: opportunity.capacityId,
    title: opportunity.title,
    companyId: opportunity.companyId,
    companyName: opportunity.companyName,
    academicYear: opportunity.academicYear,
    location: opportunity.location,
    requiredSkills: opportunity.requiredSkills,
    minimumGpa: opportunity.minimumGpa,
    maleCapacity: opportunity.maleCapacity,
    femaleCapacity: opportunity.femaleCapacity,
    capacityUpdatedAt: opportunity.capacityUpdatedAt,
    companyUpdatedAt: opportunity.companyUpdatedAt,
  };
}

function evaluateApplication(
  input: PlacementMatchingApplicationInput,
  opportunity: PlacementMatchingOpportunityInput | undefined,
  academicYear: string,
  generatedAt: string,
  existingPlacementStudentIds: ReadonlySet<string>
): {
  status: PlacementEligibilityStatus;
  reasons: string[];
} {
  const reasons: string[] = [];
  let status: PlacementEligibilityStatus = 'ELIGIBLE';
  const markIneligible = (reason: string): void => {
    status = 'INELIGIBLE';
    reasons.push(reason);
  };
  const markManualReview = (reason: string): void => {
    if (status !== 'INELIGIBLE') status = 'MANUAL_REVIEW';
    reasons.push(reason);
  };

  if (
    input.student.role !== 'STUDENT' ||
    input.student.portalType !== 'INSIDER'
  ) {
    markIneligible('The applicant is not an insider student account.');
  }
  if (input.student.accountStatus !== 'ACTIVE') {
    markIneligible('The student account is not active.');
  }
  if (!input.student.profileAvailable) {
    markManualReview('The persisted student profile is unavailable.');
  } else if (input.student.enrollmentStatus !== 'ACTIVE') {
    markIneligible('The student enrollment is not active.');
  }

  if (
    input.status !== 'NOT_SUBMITTED' &&
    input.status !== 'PENDING' &&
    input.status !== 'APPROVED'
  ) {
    markIneligible(`Application status ${input.status} is not eligible.`);
  }

  if (!Number.isInteger(input.preferenceRank) || input.preferenceRank < 1 || input.preferenceRank > 5) {
    markManualReview('The application preference rank is outside the supported 1-5 range.');
  }

  if (existingPlacementStudentIds.has(input.student.userId)) {
    markIneligible(
      'The student already has an active placement or a non-terminated placement in this academic year.'
    );
  }

  if (!opportunity && input.status !== 'NOT_SUBMITTED') {
    markIneligible('The referenced internship opportunity is unavailable.');
    return { status, reasons };
  }
  if (!opportunity) return { status, reasons };

  if (opportunity.academicYear !== academicYear) {
    markIneligible('The opportunity does not belong to this placement run academic year.');
  }
  if (
    opportunity.status !== 'APPROVED' ||
    opportunity.companyStatus !== 'ACTIVE'
  ) {
    markIneligible('The opportunity or its company is not approved and active.');
  }
  if (new Date(opportunity.applicationDeadline).getTime() < new Date(generatedAt).getTime()) {
    markIneligible('The opportunity application deadline has passed.');
  }
  if (
    !Number.isInteger(opportunity.remainingSlots) ||
    opportunity.remainingSlots <= 0
  ) {
    markIneligible('The opportunity has no remaining total capacity.');
  }
  if (
    !Number.isInteger(opportunity.totalSlots) ||
    opportunity.totalSlots <= 0 ||
    opportunity.remainingSlots > opportunity.totalSlots
  ) {
    markManualReview('The opportunity total or remaining capacity is inconsistent.');
  }

  if (opportunity.minimumGpa !== null) {
    const cgpa = input.student.cgpa;
    if (cgpa === null || !Number.isFinite(cgpa)) {
      markManualReview(
        'CGPA is unavailable, so the configured minimum GPA cannot be verified.'
      );
    } else if (cgpa < opportunity.minimumGpa) {
      markIneligible(
        `Student CGPA ${cgpa} is below the opportunity minimum GPA ${opportunity.minimumGpa}.`
      );
    }
  }

  const genderCapacityConfigured =
    opportunity.maleCapacity !== null || opportunity.femaleCapacity !== null;
  if (genderCapacityConfigured) {
    if (
      opportunity.maleCapacity === null ||
      opportunity.femaleCapacity === null ||
      opportunity.maleCapacity + opportunity.femaleCapacity !==
        opportunity.totalSlots
    ) {
      markManualReview('Configured gender capacities are inconsistent.');
    }
    if (!opportunity.genderUsage.known) {
      if (opportunity.genderUsage.reasons.length === 0) {
        markManualReview(
          'Existing gender-specific capacity usage cannot be established.'
        );
      } else {
        for (const reason of opportunity.genderUsage.reasons) {
          markManualReview(reason);
        }
      }
    }
    if (!input.student.gender) {
      markManualReview(
        'Student gender is unavailable and the opportunity has gender-specific capacity.'
      );
    }
  }

  return { status, reasons };
}

function compareCost(
  left: LexicographicCost,
  right: LexicographicCost
): number {
  if (left.preferenceRank !== right.preferenceRank) {
    return left.preferenceRank < right.preferenceRank ? -1 : 1;
  }
  if (left.scorePenalty !== right.scorePenalty) {
    return left.scorePenalty < right.scorePenalty ? -1 : 1;
  }
  return 0;
}

function addCost(
  left: LexicographicCost,
  right: LexicographicCost
): LexicographicCost {
  return {
    preferenceRank: left.preferenceRank + right.preferenceRank,
    scorePenalty: left.scorePenalty + right.scorePenalty,
  };
}

function subtractCost(
  left: LexicographicCost,
  right: LexicographicCost
): LexicographicCost {
  const preferenceRank = left.preferenceRank - right.preferenceRank;
  let scorePenalty = left.scorePenalty - right.scorePenalty;
  if (Math.abs(scorePenalty) < 1e-10) scorePenalty = 0;
  return { preferenceRank, scorePenalty };
}

function negateCost(cost: LexicographicCost): LexicographicCost {
  return {
    preferenceRank: -cost.preferenceRank,
    scorePenalty: -cost.scorePenalty,
  };
}

class MinCostFlowNetwork {
  private readonly edges: FlowEdge[][] = [];

  addNode(): number {
    this.edges.push([]);
    return this.edges.length - 1;
  }

  addEdge(
    from: number,
    to: number,
    capacity: number,
    cost: LexicographicCost,
    candidateId?: string
  ): number {
    const forwardIndex = this.edges[from].length;
    const reverseIndex = this.edges[to].length;
    this.edges[from].push({
      to,
      reverseEdgeIndex: reverseIndex,
      capacity,
      cost,
      ...(candidateId ? { candidateId } : {}),
    });
    this.edges[to].push({
      to: from,
      reverseEdgeIndex: forwardIndex,
      capacity: 0,
      cost: negateCost(cost),
    });
    return forwardIndex;
  }

  edge(from: number, edgeIndex: number): FlowEdge {
    return this.edges[from][edgeIndex];
  }

  maximizeFlowWithMinimumCost(source: number, sink: number): number {
    const potentials = this.edges.map(() => ({ ...EMPTY_COST }));
    let totalFlow = 0;

    while (true) {
      const distances: Array<LexicographicCost | null> = this.edges.map(
        () => null
      );
      const previousNodes = this.edges.map(() => -1);
      const previousEdges = this.edges.map(() => -1);
      const queue: FlowQueueEntry[] = [];
      distances[source] = { ...EMPTY_COST };
      this.push(queue, { node: source, distance: { ...EMPTY_COST } });

      while (queue.length > 0) {
        const current = this.pop(queue);
        if (!current) break;
        const currentDistance = distances[current.node];
        if (
          currentDistance === null ||
          compareCost(current.distance, currentDistance) !== 0
        ) {
          continue;
        }

        for (const [edgeIndex, edge] of this.edges[current.node].entries()) {
          if (edge.capacity <= 0) continue;
          const reducedCost = addCost(
            edge.cost,
            subtractCost(potentials[current.node], potentials[edge.to])
          );
          const candidateDistance = addCost(currentDistance, reducedCost);
          const knownDistance = distances[edge.to];
          if (
            knownDistance === null ||
            compareCost(candidateDistance, knownDistance) < 0
          ) {
            distances[edge.to] = candidateDistance;
            previousNodes[edge.to] = current.node;
            previousEdges[edge.to] = edgeIndex;
            this.push(queue, { node: edge.to, distance: candidateDistance });
          }
        }
      }

      if (distances[sink] === null) break;
      for (let node = 0; node < distances.length; node += 1) {
        const distance = distances[node];
        if (distance !== null) potentials[node] = addCost(potentials[node], distance);
      }

      let node = sink;
      while (node !== source) {
        const previousNode = previousNodes[node];
        const edgeIndex = previousEdges[node];
        if (previousNode < 0 || edgeIndex < 0) {
          throw new Error('Placement matching flow path is incomplete.');
        }
        const edge = this.edges[previousNode][edgeIndex];
        edge.capacity -= 1;
        this.edges[node][edge.reverseEdgeIndex].capacity += 1;
        node = previousNode;
      }
      totalFlow += 1;
    }
    return totalFlow;
  }

  private push(queue: FlowQueueEntry[], entry: FlowQueueEntry): void {
    queue.push(entry);
    let child = queue.length - 1;
    while (child > 0) {
      const parent = Math.floor((child - 1) / 2);
      if (this.compareQueueEntry(queue[parent], queue[child]) <= 0) break;
      [queue[parent], queue[child]] = [queue[child], queue[parent]];
      child = parent;
    }
  }

  private pop(queue: FlowQueueEntry[]): FlowQueueEntry | undefined {
    const first = queue[0];
    const last = queue.pop();
    if (!first || !last || queue.length === 0) return first;
    queue[0] = last;
    let parent = 0;
    while (true) {
      const left = parent * 2 + 1;
      const right = left + 1;
      let smallest = parent;
      if (
        left < queue.length &&
        this.compareQueueEntry(queue[left], queue[smallest]) < 0
      ) {
        smallest = left;
      }
      if (
        right < queue.length &&
        this.compareQueueEntry(queue[right], queue[smallest]) < 0
      ) {
        smallest = right;
      }
      if (smallest === parent) break;
      [queue[parent], queue[smallest]] = [queue[smallest], queue[parent]];
      parent = smallest;
    }
    return first;
  }

  private compareQueueEntry(
    left: FlowQueueEntry,
    right: FlowQueueEntry
  ): number {
    const costOrder = compareCost(left.distance, right.distance);
    return costOrder === 0 ? left.node - right.node : costOrder;
  }
}

function prepareOpportunity(
  input: PlacementMatchingOpportunityInput
): PreparedOpportunity {
  const manualReviewReasons = [...input.genderUsage.reasons];
  const genderCapacityConfigured =
    input.maleCapacity !== null || input.femaleCapacity !== null;
  let blocked = false;
  let remainingMaleSlots: number | null = null;
  let remainingFemaleSlots: number | null = null;

  if (genderCapacityConfigured) {
    if (
      input.maleCapacity === null ||
      input.femaleCapacity === null ||
      input.maleCapacity + input.femaleCapacity !== input.totalSlots
    ) {
      manualReviewReasons.push('Gender capacities do not equal total opportunity capacity.');
      blocked = true;
    } else if (!input.genderUsage.known) {
      if (manualReviewReasons.length === 0) {
        manualReviewReasons.push(
          'Existing gender-specific capacity usage cannot be established.'
        );
      }
      blocked = true;
    } else if (
      input.genderUsage.maleUsed > input.maleCapacity ||
      input.genderUsage.femaleUsed > input.femaleCapacity
    ) {
      manualReviewReasons.push('Existing placements exceed configured gender capacity.');
      blocked = true;
    } else {
      remainingMaleSlots = input.maleCapacity - input.genderUsage.maleUsed;
      remainingFemaleSlots =
        input.femaleCapacity - input.genderUsage.femaleUsed;
    }
  }

  return {
    input,
    blocked,
    result: {
      capacityId: input.capacityId,
      title: input.title,
      companyId: input.companyId,
      companyName: input.companyName,
      totalSlots: input.totalSlots,
      remainingSlots: Math.max(0, input.remainingSlots),
      genderCapacityConfigured,
      genderUsageKnown: input.genderUsage.known,
      maleCapacity: input.maleCapacity,
      femaleCapacity: input.femaleCapacity,
      maleUsedBeforeRun: input.genderUsage.maleUsed,
      femaleUsedBeforeRun: input.genderUsage.femaleUsed,
      remainingMaleSlots,
      remainingFemaleSlots,
      requiredSkills: input.requiredSkills,
      minimumGpa: input.minimumGpa,
      allocatedTotal: 0,
      allocatedMale: 0,
      allocatedFemale: 0,
      manualReviewReasons,
    },
  };
}

function applyManualPreferenceHolds(
  evaluated: EvaluatedApplication[]
): void {
  const byStudent = new Map<string, EvaluatedApplication[]>();
  for (const application of evaluated) {
    const studentId = application.input.student.userId;
    const applications = byStudent.get(studentId) ?? [];
    applications.push(application);
    byStudent.set(studentId, applications);
  }

  for (const applications of byStudent.values()) {
    const manualPreferenceRanks = applications
      .filter(
        ({ result }) =>
          result.eligibility.status === 'MANUAL_REVIEW' ||
          (result.eligibility.status === 'ELIGIBLE' &&
            result.score.finalScore === null)
      )
      .map(({ input }) => input.preferenceRank);
    if (manualPreferenceRanks.length === 0) continue;

    const highestUnresolvedRank = Math.min(...manualPreferenceRanks);
    for (const { input, result } of applications) {
      if (
        result.eligibility.status === 'ELIGIBLE' &&
        input.preferenceRank > highestUnresolvedRank
      ) {
        result.allocation.status = 'MANUAL_REVIEW';
        result.allocation.reasons.push(
          'A higher-ranked application is on hold for manual review; lower preferences were not auto-selected.'
        );
      }
    }
  }
}

function allocate(
  evaluated: EvaluatedApplication[],
  opportunities: Map<string, PreparedOpportunity>
): number {
  const sortedStudents = [
    ...new Set(
      evaluated.map(({ input }) => input.student.userId)
    ),
  ].sort((left, right) => left.localeCompare(right));
  const sortedCapacities = [...opportunities.keys()].sort((a, b) =>
    a.localeCompare(b)
  );
  const network = new MinCostFlowNetwork();
  const source = network.addNode();
  const studentNodes = new Map<string, number>();
  const opportunityNodes = new Map<string, number>();
  const categoryNodes = new Map<string, number>();
  const candidateEdges = new Map<string, ApplicationFlowEdge>();

  for (const studentId of sortedStudents) {
    studentNodes.set(studentId, network.addNode());
  }
  for (const capacityId of sortedCapacities) {
    const opportunity = opportunities.get(capacityId);
    if (!opportunity || opportunity.blocked) continue;
    opportunityNodes.set(capacityId, network.addNode());
    if (opportunity.result.genderCapacityConfigured) {
      categoryNodes.set(`${capacityId}:MALE`, network.addNode());
      categoryNodes.set(`${capacityId}:FEMALE`, network.addNode());
    } else {
      categoryNodes.set(`${capacityId}:ALL`, network.addNode());
    }
  }
  const sink = network.addNode();

  for (const studentId of sortedStudents) {
    const studentNode = studentNodes.get(studentId);
    if (studentNode === undefined) continue;
    network.addEdge(source, studentNode, 1, EMPTY_COST);
  }

  for (const capacityId of sortedCapacities) {
    const prepared = opportunities.get(capacityId);
    const opportunityNode = opportunityNodes.get(capacityId);
    if (!prepared || prepared.blocked || opportunityNode === undefined) continue;
    const totalRemaining = Math.min(
      prepared.input.totalSlots,
      prepared.input.remainingSlots
    );
    if (prepared.result.genderCapacityConfigured) {
      for (const gender of ['MALE', 'FEMALE'] as const) {
        const categoryNode = categoryNodes.get(`${capacityId}:${gender}`);
        const genderRemaining =
          gender === 'MALE'
            ? prepared.result.remainingMaleSlots
            : prepared.result.remainingFemaleSlots;
        if (categoryNode === undefined || genderRemaining === null) continue;
        network.addEdge(
          categoryNode,
          opportunityNode,
          Math.max(0, Math.min(genderRemaining, totalRemaining)),
          EMPTY_COST
        );
      }
    } else {
      const categoryNode = categoryNodes.get(`${capacityId}:ALL`);
      if (categoryNode !== undefined) {
        network.addEdge(
          categoryNode,
          opportunityNode,
          totalRemaining,
          EMPTY_COST
        );
      }
    }
    network.addEdge(opportunityNode, sink, totalRemaining, EMPTY_COST);
  }

  const flowCandidates = evaluated
    .filter(
      ({ result }) =>
        result.eligibility.status === 'ELIGIBLE' &&
        result.allocation.status !== 'MANUAL_REVIEW' &&
        result.score.finalScore !== null
    )
    .sort(
      (left, right) =>
        left.input.student.userId.localeCompare(right.input.student.userId) ||
        left.input.preferenceRank - right.input.preferenceRank ||
        left.input.capacityId.localeCompare(right.input.capacityId) ||
        left.input.candidateId.localeCompare(right.input.candidateId)
    );

  for (const { input, result } of flowCandidates) {
    const capacityId = input.capacityId;
    const prepared = opportunities.get(capacityId);
    if (!prepared || prepared.blocked) continue;
    const studentNode = studentNodes.get(input.student.userId);
    if (studentNode === undefined) continue;
    const categoryKey = prepared.result.genderCapacityConfigured
      ? `${capacityId}:${input.student.gender ?? 'UNKNOWN'}`
      : `${capacityId}:ALL`;
    const categoryNode = categoryNodes.get(categoryKey);
    if (categoryNode === undefined) {
      result.allocation.status = 'MANUAL_REVIEW';
      result.allocation.reasons.push(
        'The student cannot be assigned to a configured gender capacity category.'
      );
      continue;
    }

    const edgeIndex = network.addEdge(
      studentNode,
      categoryNode,
      1,
      {
        preferenceRank: input.preferenceRank,
        scorePenalty: 100 - result.score.finalScore!,
      },
      input.candidateId
    );
    candidateEdges.set(input.candidateId, {
      from: studentNode,
      edgeIndex,
    });
  }

  const flow = network.maximizeFlowWithMinimumCost(source, sink);
  for (const { input, result } of evaluated) {
    const candidateEdge = candidateEdges.get(input.candidateId);
    if (!candidateEdge) continue;
    const edge = network.edge(candidateEdge.from, candidateEdge.edgeIndex);
    if (edge.capacity === 0) {
      result.allocation = {
        status: 'ALLOCATED',
        selected: true,
        reasons: [
          `Allocated to preference ${input.preferenceRank} through capacity-constrained optimization.`,
        ],
      };
      const opportunity = opportunities.get(input.capacityId);
      if (opportunity) {
        opportunity.result.allocatedTotal += 1;
        if (input.student.gender === 'MALE') {
          opportunity.result.allocatedMale += 1;
        } else if (input.student.gender === 'FEMALE') {
          opportunity.result.allocatedFemale += 1;
        }
      }
    }
  }

  const assignedStudents = new Map<string, number>();
  for (const { input, result } of evaluated) {
    if (result.allocation.status === 'ALLOCATED') {
      assignedStudents.set(input.student.userId, input.preferenceRank);
    }
  }

  for (const { input, result } of evaluated) {
    if (
      result.eligibility.status !== 'ELIGIBLE' ||
      result.allocation.status === 'ALLOCATED' ||
      result.allocation.status === 'MANUAL_REVIEW'
    ) {
      continue;
    }
    const assignedRank = assignedStudents.get(input.student.userId);
    if (assignedRank !== undefined) {
      result.allocation.reasons.push(
        assignedRank < input.preferenceRank
          ? `The student was allocated to higher preference ${assignedRank}.`
          : `The student was allocated to preference ${assignedRank}; no duplicate placement was made.`
      );
      continue;
    }

    const opportunity = opportunities.get(input.capacityId);
    if (!opportunity) {
      result.allocation.reasons.push('The opportunity was not available to the allocator.');
      continue;
    }
    if (opportunity.blocked) {
      result.allocation.status = 'MANUAL_REVIEW';
      result.allocation.reasons.push(...opportunity.result.manualReviewReasons);
      continue;
    }
    if (
      opportunity.result.genderCapacityConfigured &&
      input.student.gender === 'MALE' &&
      opportunity.result.allocatedMale >=
        (opportunity.input.maleCapacity ?? 0) -
          opportunity.input.genderUsage.maleUsed
    ) {
      result.allocation.reasons.push('Male-specific capacity is full.');
    } else if (
      opportunity.result.genderCapacityConfigured &&
      input.student.gender === 'FEMALE' &&
      opportunity.result.allocatedFemale >=
        (opportunity.input.femaleCapacity ?? 0) -
          opportunity.input.genderUsage.femaleUsed
    ) {
      result.allocation.reasons.push('Female-specific capacity is full.');
    } else if (
      opportunity.result.allocatedTotal >=
      Math.min(opportunity.input.totalSlots, opportunity.input.remainingSlots)
    ) {
      result.allocation.reasons.push('Total opportunity capacity is full.');
    } else {
      result.allocation.reasons.push(
        'Not selected after maximizing allocations and applying preference and matching-score priorities.'
      );
    }
  }
  return flow;
}

export function generatePlacementMatching(
  input: PlacementMatchingInput,
  configuration: PlacementMatchingConfiguration =
    DEFAULT_PLACEMENT_MATCHING_CONFIGURATION
): PlacementMatchingRunResult {
  validateConfiguration(configuration);

  const opportunityInputs = [...input.opportunities].sort((a, b) =>
    a.capacityId.localeCompare(b.capacityId)
  );
  const opportunityResults = new Map<string, PreparedOpportunity>();
  for (const opportunity of opportunityInputs) {
    opportunityResults.set(opportunity.capacityId, prepareOpportunity(opportunity));
  }

  const evaluated: EvaluatedApplication[] = input.applications
    .slice()
    .sort(
      (left, right) =>
        left.student.userId.localeCompare(right.student.userId) ||
        left.preferenceRank - right.preferenceRank ||
        left.capacityId.localeCompare(right.capacityId) ||
        left.candidateId.localeCompare(right.candidateId)
    )
    .map((application) => {
      const opportunity = opportunityInputs.find(
        (item) => item.capacityId === application.capacityId
      );
      const eligibility = evaluateApplication(
        application,
        opportunity,
        input.academicYear,
        input.generatedAt,
        input.existingPlacementStudentIds
      );
      const score = calculateScore(application, opportunity, configuration);
      const allocationReasons =
        eligibility.status === 'ELIGIBLE' ? [] : [...eligibility.reasons];
      let allocationStatus: PlacementMatchingApplicationResult['allocation']['status'];
      if (eligibility.status === 'INELIGIBLE') {
        allocationStatus = 'INELIGIBLE';
      } else if (eligibility.status === 'MANUAL_REVIEW') {
        allocationStatus = 'MANUAL_REVIEW';
      } else if (score.finalScore === null) {
        allocationStatus = 'MANUAL_REVIEW';
        allocationReasons.push(
          `Matching score unavailable: ${score.unavailableCriteria.join(', ')}.`
        );
      } else {
        allocationStatus = 'NOT_ALLOCATED';
      }

      const preparedOpportunity = opportunityResults.get(application.capacityId);
      if (preparedOpportunity?.blocked && eligibility.status === 'ELIGIBLE') {
        eligibility.status = 'MANUAL_REVIEW';
        eligibility.reasons.push(
          ...preparedOpportunity.result.manualReviewReasons
        );
        allocationStatus = 'MANUAL_REVIEW';
        allocationReasons.push(
          ...preparedOpportunity.result.manualReviewReasons
        );
      }

      return {
        input: application,
        result: {
          candidateId: application.candidateId,
          applicationId: application.applicationId,
          student: application.student,
          opportunity: applicationOpportunity(opportunity),
          preferenceRank: application.preferenceRank,
          preferredPosition: application.preferredPosition,
          preferredLocation: application.preferredLocation,
          skills: application.skills,
          applicationStatus: application.status,
          sourceSnapshot: {
            applicationUpdatedAt:
              application.applicationId === null
                ? null
                : application.updatedAt,
            studentUserUpdatedAt: application.student.userUpdatedAt,
            studentProfileUpdatedAt: application.student.profileUpdatedAt,
            capacityUpdatedAt: opportunity?.capacityUpdatedAt ?? '',
            companyUpdatedAt: opportunity?.companyUpdatedAt ?? '',
          },
          eligibility,
          score,
          allocation: {
            status: allocationStatus,
            selected: false,
            reasons: allocationReasons,
          },
        },
      };
    });

  applyManualPreferenceHolds(evaluated);
  const flow = allocate(evaluated, opportunityResults);
  const submittedApplications = evaluated.filter(
    ({ input: application }) => application.applicationId !== null
  );
  const nonApplicantGroups = new Map<string, EvaluatedApplication[]>();
  for (const candidate of evaluated) {
    if (candidate.input.applicationId !== null) continue;
    const candidates =
      nonApplicantGroups.get(candidate.input.student.userId) ?? [];
    candidates.push(candidate);
    nonApplicantGroups.set(candidate.input.student.userId, candidates);
  }
  const applications = [
    ...submittedApplications.map(({ result }) => result),
    ...Array.from(nonApplicantGroups.values()).map((candidates) => {
      const selected =
        candidates.find(
          ({ result }) =>
            result.allocation.status === 'ALLOCATED' &&
            result.allocation.selected
        ) ??
        candidates.find(
          ({ result }) => result.allocation.status === 'MANUAL_REVIEW'
        ) ??
        candidates.find(({ result }) => result.eligibility.status === 'ELIGIBLE') ??
        candidates[0];
      return selected.result;
    }),
  ];
  const eligibleApplicationCount = applications.filter(
    (result) => result.eligibility.status === 'ELIGIBLE'
  ).length;
  const ineligibleApplicationCount = applications.filter(
    (result) => result.eligibility.status === 'INELIGIBLE'
  ).length;
  const manualReviewApplicationCount = applications.filter(
    (result) =>
      result.eligibility.status === 'MANUAL_REVIEW' ||
      result.allocation.status === 'MANUAL_REVIEW'
  ).length;
  const allocatedStudentCount = flow;
  const eligibleStudentIds = new Set(
    applications
      .filter((result) => result.eligibility.status === 'ELIGIBLE')
      .map((result) => result.student.userId)
  );
  const allocatedStudentIds = new Set(
    applications
      .filter((result) => result.allocation.status === 'ALLOCATED')
      .map((result) => result.student.userId)
  );
  const manualReviewStudentIds = new Set(
    applications
      .filter(
        (result) =>
          result.eligibility.status === 'MANUAL_REVIEW' ||
          result.allocation.status === 'MANUAL_REVIEW'
      )
      .map((result) => result.student.userId)
  );
  const processedStudentIds = new Set(
    applications.map((result) => result.student.userId)
  );
  const studentsWithApplications = new Set(
    applications
      .filter((result) => result.applicationId !== null)
      .map((result) => result.student.userId)
  );

  return {
    schemaVersion: 1,
    academicYear: input.academicYear,
    generatedAt: input.generatedAt,
    scoring: {
      formula: 'GPA * 0.50 + SkillMatch * 0.25 + LocationMatch * 0.25',
      gpaScaleMaximum: configuration.gpaScaleMaximum,
      weights: configuration.weights,
      locationPolicy: configuration.locationPolicy,
      missingSkillsPolicy: configuration.missingSkillsPolicy,
      excludedCriteria: ['STAFF_RELATED'],
    },
    allocationObjective: [
      'MAXIMIZE_ALLOCATED_STUDENTS',
      'MINIMIZE_TOTAL_PREFERENCE_RANK',
      'MAXIMIZE_TOTAL_MATCH_SCORE',
      'DETERMINISTIC_SORTED_ID_TIE_BREAK',
    ],
    summary: {
      applicationCount: submittedApplications.length,
      eligibleApplicationCount,
      ineligibleApplicationCount,
      manualReviewApplicationCount,
      allocatedStudentCount,
      unallocatedEligibleStudentCount: Math.max(
        0,
        eligibleStudentIds.size - allocatedStudentIds.size
      ),
      totalStudentsProcessed: processedStudentIds.size,
      studentsWithApplications: studentsWithApplications.size,
      studentsWithoutApplications:
        processedStudentIds.size - studentsWithApplications.size,
      manualReviewStudentCount: manualReviewStudentIds.size,
      unallocatedStudentCount: Math.max(
        0,
        processedStudentIds.size -
          allocatedStudentIds.size -
          manualReviewStudentIds.size
      ),
    },
    opportunities: [...opportunityResults.values()].map(({ result }) => result),
    applications,
  };
}
