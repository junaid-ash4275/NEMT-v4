import { fireEvent, render, screen, within } from '@testing-library/react';
import WeeklyTimesheet from './WeeklyTimesheet';

function change(day, label, value) {
  fireEvent.change(within(screen.getByRole('group', { name: day })).getByLabelText(label), { target: { value } });
}

test('totals the example week and subtracts unpaid breaks', () => {
  render(<WeeklyTimesheet />);
  fireEvent.click(screen.getByRole('button', { name: 'Try example' }));
  const status = screen.getByRole('status');
  expect(status.textContent).toContain('40 h 0 min');
  expect(status.textContent).toContain('40.00 decimal hours');
  change('Monday', 'Unpaid break (min)', '45');
  expect(status.textContent).toContain('39 h 45 min');
  expect(status.textContent).toContain('39.75 decimal hours');
});

test('includes overnight shifts and rejects breaks longer than the shift', () => {
  render(<WeeklyTimesheet />);
  change('Sunday', 'Start', '22:00');
  change('Sunday', 'End', '06:00');
  change('Sunday', 'Unpaid break (min)', '30');
  const status = screen.getByRole('status');
  expect(status.textContent).toContain('7 h 30 min');
  change('Sunday', 'Unpaid break (min)', '481');
  expect(status.textContent).toContain('correct Sunday');
  expect(within(screen.getByRole('group', { name: 'Sunday' })).getByText('Break must be whole minutes within the shift.')).toBeTruthy();
});

test('withholds totals for partial shifts and clears the week', () => {
  render(<WeeklyTimesheet />);
  change('Tuesday', 'Start', '08:15');
  const status = screen.getByRole('status');
  expect(status.textContent).toContain('correct Tuesday');
  change('Tuesday', 'End', '08:15');
  expect(status.textContent).toContain('0 h 0 min');
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(within(screen.getByRole('group', { name: 'Tuesday' })).getByLabelText('Start').value).toBe('');
  expect(status.textContent).toContain('0.00 decimal hours');
});
