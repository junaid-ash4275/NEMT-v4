import { fireEvent, render, screen } from '@testing-library/react';
import DateSpan from './DateSpan';

function setDates(start, end) {
  fireEvent.change(screen.getByLabelText('Start date'), { target: { value: start } });
  fireEvent.change(screen.getByLabelText('End date'), { target: { value: end } });
}

test('counts across leap day and breaks the result into weeks and days', () => {
  render(<DateSpan />);
  fireEvent.click(screen.getByText('Load example'));
  expect(screen.getByText('8 days')).toBeTruthy();
  expect(screen.getByText('1 week and 1 day')).toBeTruthy();
  fireEvent.click(screen.getByLabelText('Count both start and end dates'));
  expect(screen.getByText('9 days')).toBeTruthy();
});

test('counts calendar dates across a daylight-saving boundary', () => {
  render(<DateSpan />);
  setDates('2024-03-09', '2024-03-11');
  expect(screen.getByText('2 days')).toBeTruthy();
});

test('same-day inclusive range is one day; reversed dates are rejected', () => {
  render(<DateSpan />);
  setDates('2025-01-01', '2025-01-01');
  expect(screen.getByText('0 days')).toBeTruthy();
  fireEvent.click(screen.getByLabelText('Count both start and end dates'));
  expect(screen.getByText('1 day')).toBeTruthy();
  setDates('2025-01-02', '2025-01-01');
  expect(screen.getByRole('status').textContent).toBe('End date must be on or after the start date.');
  fireEvent.click(screen.getByText('Clear'));
  expect(screen.getByRole('status').textContent).toBe('Select two dates to see the result.');
  expect(screen.getByLabelText('Count both start and end dates').checked).toBe(false);
});
