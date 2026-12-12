export interface PendingApplicationsByBatch {
  batch: string;
  count: number;
}

export interface InternshipApplicationCycleDTO {
  isOpen: boolean;
  eligibleBatches: string[];
  availableBatches: string[];
  pendingApplicationsByBatch: PendingApplicationsByBatch[];
}
