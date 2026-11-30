import { afterEach, describe, expect, it } from 'vitest';
import { formatCents } from '@/lib/money';
import { dayHeading, formatDateTime, longDate, weekRange } from '@/lib/lisbon';
import { activateLocale, t } from './index';

afterEach(() => {
  activateLocale('en');
});

describe('Portuguese', () => {
  it('reads texts from the Portuguese catalogue once active', () => {
    // Arrange
    activateLocale('pt');

    // Act / Assert
    expect(t.nav.sessions).toBe('Sessões');
    expect(t.errors.minutes(1)).toBe('1 minuto');
    expect(t.errors.minutes(15)).toBe('15 minutos');
    expect(document.documentElement.lang).toBe('pt-PT');
  });

  it('writes dates the Portuguese way, still in Lisbon time', () => {
    // Arrange
    activateLocale('pt');

    // Act / Assert
    expect(dayHeading('2026-07-14')).toBe('Terça-feira, 14 de julho');
    expect(weekRange('2026-07-13')).toBe('13 – 19 de julho');
    expect(weekRange('2026-06-29')).toBe('29 de junho – 5 de julho');
    expect(longDate('2026-07-01')).toBe('1 de julho de 2026');
    expect(formatDateTime('2026-07-14T19:30:00Z')).toBe('terça 14 jul., 20:30');
  });

  it('writes euros the Portuguese way', () => {
    // Arrange
    activateLocale('pt');

    // Act / Assert (Intl separates amount and symbol with a no-break space)
    expect(formatCents(5000).replace(/\s/g, ' ')).toBe('50,00 €');
  });

  it('switches back to English', () => {
    // Arrange
    activateLocale('pt');

    // Act
    activateLocale('en');

    // Assert
    expect(t.nav.sessions).toBe('Sessions');
    expect(dayHeading('2026-07-14')).toBe('Tuesday 14 July');
    expect(formatCents(5000)).toBe('€50.00');
    expect(document.documentElement.lang).toBe('en-GB');
  });
});
