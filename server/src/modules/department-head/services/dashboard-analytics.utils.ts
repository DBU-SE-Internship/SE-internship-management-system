const ETHIOPIAN_CALENDAR_LOCALE = 'en-u-ca-ethiopic';
const ETHIOPIAN_TIME_ZONE = 'Africa/Addis_Ababa';
const BATCH_YEAR_PATTERN = /^\s*(\d{4})(?:\s*E\.?C\.?)?\s*$/i;

export function getEthiopianCalendarYear(date: Date = new Date()): number {
  const yearPart = new Intl.DateTimeFormat(ETHIOPIAN_CALENDAR_LOCALE, {
    year: 'numeric',
    timeZone: ETHIOPIAN_TIME_ZONE,
  })
    .formatToParts(date)
    .find((part) => part.type === 'year')?.value;
  const year = Number(yearPart);

  if (!yearPart || !Number.isInteger(year) || year < 1) {
    throw new Error('Unable to determine the current Ethiopian calendar year.');
  }

  return year;
}

export function getBatchYear(batch: string): number | null {
  const match = BATCH_YEAR_PATTERN.exec(batch);
  return match ? Number(match[1]) : null;
}

export function compareBatches(left: string, right: string): number {
  const leftYear = getBatchYear(left);
  const rightYear = getBatchYear(right);

  if (leftYear !== null && rightYear !== null && leftYear !== rightYear) {
    return leftYear - rightYear;
  }
  if (leftYear !== null && rightYear === null) return -1;
  if (leftYear === null && rightYear !== null) return 1;
  return left.localeCompare(right);
}

function mostRecentBatch(batches: string[]): string | null {
  return [...batches].sort(compareBatches).at(-1) ?? null;
}

export function selectDefaultBatch(
  availableBatches: string[],
  officiallyActiveBatches: string[],
  expectedBatchYear: number
): string | null {
  const activeAvailableBatches = officiallyActiveBatches.filter((batch) =>
    availableBatches.includes(batch)
  );
  const activeBatch = mostRecentBatch(activeAvailableBatches);
  if (activeBatch) return activeBatch;

  const expectedBatch = availableBatches.find(
    (batch) => getBatchYear(batch) === expectedBatchYear
  );
  if (expectedBatch) return expectedBatch;

  return mostRecentBatch(availableBatches);
}
