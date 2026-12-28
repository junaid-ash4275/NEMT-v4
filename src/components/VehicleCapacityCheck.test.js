import { fireEvent, render, screen } from '@testing-library/react';
import VehicleCapacityCheck from './VehicleCapacityCheck';

function change(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test('keeps wheelchair spaces separate from free seats and counts attendants', () => {
  render(<VehicleCapacityCheck />);
  fireEvent.click(screen.getByRole('button', { name: 'Load example' }));
  const result = screen.getByRole('status');
  expect(result.textContent).toContain('1 seat remaining');
  expect(result.textContent).toContain('1 wheelchair space short');
  expect(result.textContent).toContain('More space needed');
  change('Wheelchair spaces', '2');
  change('Passenger seats', '3');
  expect(result.textContent).toContain('Within the entered capacity');
  expect(result.textContent).toContain('0 seats remaining');
  change('Attendants using seats', '2');
  expect(result.textContent).toContain('1 seat short');
});

test('allows zero seats for a wheelchair-only trip and clears stale results for invalid counts', () => {
  render(<VehicleCapacityCheck />);
  change('Passenger seats', '0');
  change('Wheelchair spaces', '1');
  change('Riders using seats', '0');
  change('Riders staying in wheelchairs', '1');
  const result = screen.getByRole('status');
  expect(result.textContent).toContain('Within the entered capacity');
  for (const value of ['-1', '0.5']) {
    change('Passenger seats', value);
    expect(result.textContent).toContain('Use whole numbers');
    expect(result.textContent).not.toContain('remaining');
  }
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(result.textContent).toContain('Fill in each count');
  expect(screen.getByLabelText('Wheelchair spaces').value).toBe('');
});
