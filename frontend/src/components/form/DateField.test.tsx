import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { activateLocale } from '@/i18n';
import { DateField } from './DateField';

function Form({ initial = '' }: { initial?: string }) {
  const [day, setDay] = useState(initial);
  return (
    <>
      <DateField id="day" label="Day" value={day} onChange={setDay} />
      <output aria-label="ISO day">{day}</output>
      <button
        type="button"
        onClick={() => {
          setDay('2026-12-25');
        }}
      >
        Christmas
      </button>
    </>
  );
}

describe('date field', () => {
  it('takes the date as dd/mm/yyyy and gives the form an ISO day once it is whole', async () => {
    // Arrange
    const user = userEvent.setup();
    render(<Form />);
    const field = screen.getByLabelText('Day');

    // Act
    await user.type(field, '0107');

    // Assert
    expect(field).toHaveValue('01/07');
    expect(screen.getByLabelText('ISO day')).toHaveTextContent('');

    // Act
    await user.type(field, '2026');

    // Assert
    expect(field).toHaveValue('01/07/2026');
    expect(screen.getByLabelText('ISO day')).toHaveTextContent('2026-07-01');
    expect(field).toHaveAccessibleDescription('Day/month/year, for example 25/12/2026.');
  });

  it('shows the day the form already has, and follows when the form changes it', async () => {
    // Arrange
    const user = userEvent.setup();
    render(<Form initial="2026-07-16" />);
    const field = screen.getByLabelText('Day');

    // Assert
    expect(field).toHaveValue('16/07/2026');

    // Act
    await user.click(screen.getByRole('button', { name: 'Christmas' }));

    // Assert
    expect(field).toHaveValue('25/12/2026');
  });

  it('gives no day for a date that does not exist', async () => {
    // Arrange
    const user = userEvent.setup();
    render(<Form />);

    // Act
    await user.type(screen.getByLabelText('Day'), '31022026');

    // Assert
    expect(screen.getByLabelText('ISO day')).toHaveTextContent('');
  });

  it('asks for dd/mm/aaaa in Portuguese', () => {
    // Arrange
    activateLocale('pt');

    // Act
    render(<Form />);

    // Assert
    expect(screen.getByLabelText('Day')).toHaveAttribute('placeholder', 'dd/mm/aaaa');
  });
});
