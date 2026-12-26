import { fireEvent, render, screen } from '@testing-library/react';
import DispatchCoverageCheck from './DispatchCoverageCheck';

const set = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const result = () => screen.getByRole('status').textContent;
const setShifts = (value) => set('Dispatcher shifts (one per line)', value);

beforeEach(() => render(<DispatchCoverageCheck />));

test('finds an overnight handoff gap and counts overlapping shifts only once', () => {
  fireEvent.click(screen.getByRole('button', { name: 'Try overnight example' }));
  expect(result()).toContain('30 minutes uncovered across 1 gap.');
  expect(result()).toContain('270 of 300 minutes covered.');
  expect(result()).toContain('23:15 to 23:45 (30 minutes)');
  setShifts('21:00-23:59\n00:00+1-02:00+1');
  expect(result()).toContain('23:59 to 00:00 (next day) (1 minute)');
});

test('clips out-of-window shifts and joins unsorted, adjacent and overlapping shifts', () => {
  set('Window starts', '08:00');
  set('Window ends', '12:00');
  setShifts('10:00-12:30\n14:00-15:30\n07:30-10:00\n08:30-09:30');
  expect(result()).toContain('The entire dispatch window is covered.');
  expect(result()).toContain('240 of 240 minutes covered.');
  setShifts('09:00-10:00\n11:00-11:30');
  expect(result()).toContain('150 minutes uncovered across 3 gaps.');
});

test('flags malformed shifts rather than presenting partial coverage', () => {
  set('Window starts', '21:00');
  set('Window ends', '02:00');
  expect(result()).toContain('must end after it starts');
  set('Window ends', '02:00+1');
  setShifts('21:00-22:15\n\n23:00-02:00');
  expect(result()).toContain('Shift line 3');
  expect(result()).not.toContain('minutes covered');
  setShifts('21:00-24:00');
  expect(result()).toContain('Shift line 1');
});

test('reports no coverage when no shifts are entered and resets the fields', () => {
  set('Window starts', '09:00');
  set('Window ends', '09:01');
  expect(result()).toContain('1 minute uncovered across 1 gap.');
  fireEvent.click(screen.getByRole('button', { name: 'Clear coverage check' }));
  expect(result()).toContain('Enter the dispatch window');
  expect(screen.getByLabelText('Window starts').value).toBe('');
});
