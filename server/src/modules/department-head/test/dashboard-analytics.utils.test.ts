import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getEthiopianCalendarYear,
  getBatchYear,
  selectDefaultBatch,
} from '../services/dashboard-analytics.utils';

describe('department head dashboard batch selection', () => {
  it('uses the Ethiopian calendar year rather than the Gregorian year', () => {
    assert.equal(
      getEthiopianCalendarYear(new Date('2024-01-01T00:00:00.000Z')),
      2016
    );
    assert.equal(
      getEthiopianCalendarYear(new Date('2024-09-11T00:00:00.000Z')),
      2017
    );
  });

  it('recognizes stored batches with an E.C. suffix', () => {
    assert.equal(getBatchYear(' 2022 E.C. '), 2022);
    assert.equal(getBatchYear('2022'), 2022);
    assert.equal(getBatchYear('Batch Alpha'), null);
  });

  it('prefers the officially active batch over the expected batch', () => {
    assert.equal(
      selectDefaultBatch(['2021', '2022 E.C.', '2023'], ['2023'], 2022),
      '2023'
    );
  });

  it('falls back to the expected batch when no official batch is available', () => {
    assert.equal(
      selectDefaultBatch(
        ['2021', '2022', '2023'],
        [],
        2022
      ),
      '2022'
    );
  });

  it('selects the most recent official batch and falls back to the latest batch', () => {
    assert.equal(
      selectDefaultBatch(['2021', '2022', '2023'], ['2021', '2022'], 2023),
      '2022'
    );
    assert.equal(selectDefaultBatch(['2021', '2023', '2022'], [], 2020), '2023');
    assert.equal(selectDefaultBatch([], [], 2020), null);
  });
});
