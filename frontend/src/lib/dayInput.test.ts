import { describe, expect, it } from 'vitest';
import { toDayText, toIsoDay, typedDay } from './dayInput';

describe('date field text', () => {
  it('shows an ISO day as dd/mm/yyyy, and nothing for anything else', () => {
    // Arrange / Act / Assert
    expect(toDayText('2026-07-01')).toBe('01/07/2026');
    expect(toDayText('')).toBe('');
    expect(toDayText('soon')).toBe('');
  });

  it.each([
    ['01/07/2026', '2026-07-01'],
    ['29/02/2028', '2028-02-29'],
    ['31/02/2026', ''],
    ['29/02/2026', ''],
    ['01/13/2026', ''],
    ['1/7/2026', ''],
    ['01/07/26', ''],
    ['', ''],
  ])('reads %j as the ISO day %j', (text, iso) => {
    // Arrange / Act / Assert
    expect(toIsoDay(text)).toBe(iso);
  });

  it.each([
    ['0', '0'],
    ['01', '01'],
    ['01/', '01/'],
    ['010', '01/0'],
    ['0107', '01/07'],
    ['0107/', '01/07/'],
    ['01072026', '01/07/2026'],
    ['010720269', '01/07/2026'],
    ['1/', '01/'],
    ['1/7/', '01/07/'],
    ['1/7/2026', '01/07/2026'],
    ['01/0', '01/0'],
    ['01', '01'],
    ['ab12-', '12'],
    ['2026-07-01', '01/07/2026'],
  ])('puts in the slashes while typing: %j shows %j', (raw, shown) => {
    // Arrange / Act / Assert
    expect(typedDay(raw)).toBe(shown);
  });
});
