import { fireEvent, render, screen } from '@testing-library/react';
import AppointmentPickupPlanner from './AppointmentPickupPlanner';

function change(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test('works backward from the appointment and updates when boarding time changes', () => {
  render(<AppointmentPickupPlanner />);
  change('Appointment time', '09:30');
  change('Drive to appointment (minutes)', '30');
  expect(screen.getByText('08:35')).toBeTruthy();
  expect(screen.getByText('08:45')).toBeTruthy();
  expect(screen.getByText('09:15')).toBeTruthy();
  change('Boarding time (minutes)', '0');
  expect(screen.getAllByText('08:45')).toHaveLength(2);
});

test('marks previous-day times and resets the example', () => {
  render(<AppointmentPickupPlanner />);
  fireEvent.click(screen.getByRole('button', { name: 'Try midnight example' }));
  expect(screen.getByText('23:30 (previous day)')).toBeTruthy();
  expect(screen.getByText('23:40 (previous day)')).toBeTruthy();
  expect(screen.getByText('00:15')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Reset planner' }));
  expect(screen.queryByText('Start boarding')).toBeNull();
  expect(screen.getByLabelText('Appointment time').value).toBe('');
});

test('removes stale times when durations are invalid or missing', () => {
  render(<AppointmentPickupPlanner />);
  change('Appointment time', '10:00');
  change('Drive to appointment (minutes)', '20');
  expect(screen.getByText('09:15')).toBeTruthy();
  for (const value of ['-1', '1.5', '721', '']) {
    change('Drive to appointment (minutes)', value);
    expect(screen.queryByText('Start boarding')).toBeNull();
    expect(screen.getByRole('status').textContent).toContain(value ? 'whole minutes' : 'Enter the appointment');
  }
});
