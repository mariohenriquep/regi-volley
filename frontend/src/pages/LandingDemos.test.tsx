import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { refreshRejected } from '@/test/handlers';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';

async function openDemos() {
  server.use(refreshRejected);
  const app = renderApp('/welcome');
  await screen.findByRole('heading', { name: 'See it in action' });
  return app;
}

describe('LandingDemos', () => {
  it('books a seat in the demo and shows the API call behind it', async () => {
    // Arrange
    const { user } = await openDemos();
    expect(screen.getByRole('tab', { name: /Book a session/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    // Act
    await user.click(screen.getByRole('button', { name: 'Book' }));

    // Assert
    expect(within(screen.getByRole('tabpanel')).getByText('You’re booked')).toBeInTheDocument();
    expect(screen.getByText('2 of 14 seats free')).toBeInTheDocument();
    expect(screen.getByText('9 credits left in your plan')).toBeInTheDocument();
    expect(screen.getByText('/api/v1/sessions/42/bookings')).toBeInTheDocument();
  });

  it('promotes the next in line when a player cancels', async () => {
    // Arrange
    const { user } = await openDemos();
    await user.click(screen.getByRole('tab', { name: /Fair waitlist/ }));

    // Act
    await user.click(screen.getByRole('button', { name: 'A player cancels' }));

    // Assert
    expect(screen.getByText('Ana moved up: confirmed, email sent')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start again' })).toBeInTheDocument();
  });

  it('marks attendance on the coach roster', async () => {
    // Arrange
    const { user } = await openDemos();
    await user.click(screen.getByRole('tab', { name: /Coach’s roster/ }));
    expect(screen.getByText('2 of 5 present')).toBeInTheDocument();

    // Act
    await user.click(screen.getByRole('button', { name: 'Miguel was present' }));

    // Assert
    expect(screen.getByRole('button', { name: 'Miguel was present' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('3 of 5 present')).toBeInTheDocument();
    expect(screen.getByText('/api/v1/sessions/42/attendance')).toBeInTheDocument();
  });

  it('filters the events by district, with dates as dd/mm/yyyy', async () => {
    // Arrange
    const { user } = await openDemos();
    await user.click(screen.getByRole('tab', { name: /Public events/ }));

    // Act
    await user.click(screen.getByRole('button', { name: 'Braga' }));

    // Assert
    expect(screen.getByText('Masters cup')).toBeInTheDocument();
    expect(screen.queryByText('Winter mixed tournament')).not.toBeInTheDocument();
    expect(screen.getByText('Braga · 17/01/2027')).toBeInTheDocument();
  });

  it('moves between demos with the arrow keys', async () => {
    // Arrange
    const { user } = await openDemos();
    screen.getByRole('tab', { name: /Book a session/ }).focus();

    // Act
    await user.keyboard('{ArrowDown}');

    // Assert
    const waitlist = screen.getByRole('tab', { name: /Fair waitlist/ });
    expect(waitlist).toHaveAttribute('aria-selected', 'true');
    expect(waitlist).toHaveFocus();
  });
});
