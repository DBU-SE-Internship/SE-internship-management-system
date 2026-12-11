export interface PendingApplicationsByBatch {
  batch: string;
  count: number;
}

export interface InternshipApplicationCycleSettings {
  isOpen: boolean;
  eligibleBatches: string[];
  availableBatches: string[];
  pendingApplicationsByBatch: PendingApplicationsByBatch[];
}
