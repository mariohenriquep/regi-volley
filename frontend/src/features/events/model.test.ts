import { describe, expect, it } from 'vitest';
import { eventWhen, isWebLink, toEvents } from './model';

describe('event model', () => {
  it('says when an event runs past midnight', () => {
    // Arrange / Act / Assert
    expect(eventWhen({ startsAt: '2026-11-14T21:00:00Z', endsAt: '2026-11-15T02:00:00Z' })).toBe(
      'Sat 14/11/2026, 21:00 – 02:00 (next day)',
    );
    expect(eventWhen({ startsAt: '2027-07-03T09:00:00Z', endsAt: '2027-07-03T11:00:00Z' })).toBe(
      'Sat 03/07/2027, 10:00 – 12:00',
    );
  });

  it('reads only the rows it can show', () => {
    // Arrange
    const raw = [
      {
        id: 'a',
        title: 'Cup',
        startsAt: '2026-11-14T10:00:00Z',
        endsAt: '2026-11-14T12:00:00Z',
        status: 'CANCELLED',
      },
      { id: 'b', startsAt: 'soon', endsAt: '2026-11-14T12:00:00Z' },
    ];

    // Act
    const events = toEvents(raw);

    // Assert
    expect(events).toHaveLength(1);
    expect(events[0]?.cancelled).toBe(true);
    expect(events[0]?.association).toBeUndefined();
    expect(toEvents({ not: 'a list' })).toEqual([]);
  });

  it('links only plain web addresses', () => {
    // Arrange / Act / Assert
    expect(isWebLink('https://example.org/form')).toBe(true);
    expect(isWebLink('javascript:alert(1)')).toBe(false);
    expect(isWebLink('https://exa mple.org')).toBe(false);
  });
});
