import { fetchCompanyPlacementLetterBlob } from '../api/placements.api';
import type { CompanyPlacementStatus } from '../types/placements.types';

export function placementStatusVariant(
  status: CompanyPlacementStatus
): 'success' | 'warning' | 'secondary' | 'destructive' | 'outline' {
  if (status === 'ACTIVE') return 'success';
  if (status === 'ASSIGNED') return 'secondary';
  if (status === 'COMPLETED') return 'outline';
  return 'destructive';
}

export async function downloadPlacementLetterPdf(
  placementId: string
): Promise<void> {
  const { blob, fileName } = await fetchCompanyPlacementLetterBlob(
    placementId,
    'attachment'
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
