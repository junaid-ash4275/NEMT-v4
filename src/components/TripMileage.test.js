import { fireEvent, render, screen } from '@testing-library/react';
import TripMileage from './TripMileage';

function enter(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test('counts both empty legs and keeps tenths of miles accurate', () => {
  render(<TripMileage />);
  enter('Trip start', '100.1');
  enter('Passenger pickup', '100.3');
  enter('Passenger drop-off', '102.8');
  enter('Trip end', '103.2');
  expect(screen.getByText('2.5 mi')).toBeTruthy();
  expect(screen.getByText('0.6 mi')).toBeTruthy();
  expect(screen.getByText('3.1 mi')).toBeTruthy();
});

test('allows equal readings and removes stale totals for reversed or missing entries', () => {
  render(<TripMileage />);
  fireEvent.click(screen.getByRole('button', { name: 'Load trip example' }));
  expect(screen.getByText('6 mi')).toBeTruthy();
  enter('Trip end', '12477.5');
  expect(screen.getByText('3.5 mi')).toBeTruthy();
  enter('Passenger pickup', '12449');
  expect(screen.getByRole('status').textContent).toContain('Passenger pickup must be at least');
  expect(screen.queryByText('Total miles')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Clear readings' }));
  expect(screen.getByRole('status').textContent).toContain('Enter all four readings');
  expect(screen.getByLabelText('Trip start').value).toBe('');
});

test('rejects negative and overprecise odometer readings', () => {
  render(<TripMileage />);
  fireEvent.click(screen.getByRole('button', { name: 'Load trip example' }));
  for (const value of ['-1', '123.45']) {
    enter('Trip start', value);
    expect(screen.getByRole('status').textContent).toContain('nonnegative readings');
  }
});
