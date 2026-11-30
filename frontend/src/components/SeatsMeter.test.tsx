import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { filledPercent } from '@/lib/seats';
import { SeatsMeter } from './SeatsMeter';

describe('filledPercent', () => {
  it.each([
    [0, 12, 0],
    [6, 12, 50],
    [10, 12, 83],
    [12, 12, 100],
  ])('%i of %i seats taken fills %i%%', (taken, capacity, percent) => {
    // Arrange / Act
    const result = filledPercent(taken, capacity);

    // Assert
    expect(result).toBe(percent);
  });

  it.each([
    [14, 12, 100],
    [-1, 12, 0],
    [3, 0, 0],
  ])('keeps %i of %i inside 0-100 (%i%%)', (taken, capacity, percent) => {
    // Arrange / Act
    const result = filledPercent(taken, capacity);

    // Assert
    expect(result).toBe(percent);
  });
});

describe('SeatsMeter', () => {
  it('shows the line it is given and hides the bar from screen readers', () => {
    // Arrange / Act
    const { container } = render(
      <SeatsMeter taken={10} capacity={12}>
        <p>2 of 12 seats free</p>
      </SeatsMeter>,
    );

    // Assert
    expect(screen.getByText('2 of 12 seats free')).toBeInTheDocument();
    const bar = container.querySelector('[data-slot="seats-bar"]');
    expect(bar).toHaveAttribute('aria-hidden', 'true');
    expect(bar?.firstElementChild).toHaveStyle({ width: '83%' });
  });

  it('marks a full session', () => {
    // Arrange / Act
    const { container } = render(
      <SeatsMeter taken={12} capacity={12}>
        <p>0 of 12 seats free</p>
      </SeatsMeter>,
    );

    // Assert
    expect(container.querySelector('[data-slot="seats-bar"]')).toHaveAttribute('data-full', 'true');
  });
});
