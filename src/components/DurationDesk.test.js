import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import DurationDesk from './DurationDesk';

test('adds time entries, including totals longer than a day', () => {
  render(<DurationDesk />);
  expect(screen.getByText('01:46:40')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Durations'), { target: { value: '25:20:10\n\n0:50:00' } });
  expect(screen.getByText('26:10:10')).toBeTruthy();
});

test('withholds misleading totals until invalid lines are fixed', () => {
  render(<DurationDesk />);
  fireEvent.change(screen.getByLabelText('Durations'), { target: { value: '1:00\n\n0:60' } });
  expect(screen.getByText(/Check line 3/)).toBeTruthy();
  expect(screen.getByText('—')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Clear durations' }));
  expect(screen.getByText('00:00:00')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Load example' }));
  expect(screen.getByText('01:46:40')).toBeTruthy();
});
