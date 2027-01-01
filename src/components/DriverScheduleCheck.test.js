import { fireEvent, render, screen } from '@testing-library/react';
import DriverScheduleCheck from './DriverScheduleCheck';

function enter(text) {
  fireEvent.change(screen.getByLabelText(/Trip schedule/), { target: { value: text } });
}

test('identifies overlaps and short turnarounds only for the same driver', () => {
  render(<DriverScheduleCheck />);
  fireEvent.click(screen.getByRole('button', { name: 'Load schedule example' }));
  expect(screen.getByRole('status').textContent).toContain('Valid trips: 4 · Conflicts: 2');
  expect(screen.getByText(/5 min short of turnaround/)).toBeTruthy();
  expect(screen.getByText(/15 min overlap/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Minimum turnaround (minutes)'), { target: { value: '0' } });
  expect(screen.getByRole('status').textContent).toContain('Conflicts: 1');
});

test('handles overnight trips, invalid dates and exact boundaries', () => {
  render(<DriverScheduleCheck />);
  enter('A, 1, 2027-01-01 23:30, 2027-01-02 00:30\nA, 2, 2027-01-02 00:45, 2027-01-02 01:00\nA, 3, 2027-02-30 09:00, 2027-03-01 10:00\nB, 4, 2027-01-01 10:00, 2027-01-01 09:00');
  expect(screen.getByRole('status').textContent).toContain('Valid trips: 2 · Conflicts: 0');
  expect(screen.getByRole('status').textContent).toContain('Invalid lines: 3, 4');
  fireEvent.change(screen.getByLabelText('Minimum turnaround (minutes)'), { target: { value: '16' } });
  expect(screen.getByText(/1 min short of turnaround/)).toBeTruthy();
});

test('validates turnaround and resets the form', () => {
  render(<DriverScheduleCheck />);
  fireEvent.click(screen.getByRole('button', { name: 'Load schedule example' }));
  fireEvent.change(screen.getByLabelText('Minimum turnaround (minutes)'), { target: { value: '-1' } });
  expect(screen.getByRole('status').textContent).toContain('whole turnaround time');
  fireEvent.click(screen.getByRole('button', { name: 'Reset schedule' }));
  expect(screen.getByLabelText(/Trip schedule/).value).toBe('');
  expect(screen.getByLabelText('Minimum turnaround (minutes)').value).toBe('15');
});
