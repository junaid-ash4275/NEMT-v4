import { fireEvent, render, screen } from '@testing-library/react';
import PickupPunctuality from './PickupPunctuality';

function change(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test('classifies overnight pickups and includes both window boundaries', () => {
  render(<PickupPunctuality />);
  fireEvent.click(screen.getByRole('button', { name: 'Load pickup example' }));
  const status = screen.getByRole('status');
  expect(status.textContent).toContain('2 of 4 on time (50.0%)');
  expect(screen.getByText('Line 1: 8 min early')).toBeTruthy();
  expect(screen.getByText('Line 3: 13 min late')).toBeTruthy();
  change('Early allowance (minutes)', '8');
  change('Late allowance (minutes)', '13');
  expect(status.textContent).toContain('4 of 4 on time (100.0%)');
  expect(screen.queryByRole('list')).toBeNull();
});

test('accepts pasted columns, preserves line numbers, and withholds totals on invalid dates', () => {
  render(<PickupPunctuality />);
  const label = 'Scheduled and actual pickup times';
  const row = '2028-02-29 10:00\t2028-02-29 10:11';
  change(label, '\n' + row);
  expect(screen.getByText('Line 2: 11 min late')).toBeTruthy();
  change(label, row + '\n2027-02-29 08:00, 2027-03-01 09:00');
  expect(screen.getByRole('status').textContent).toContain('Check the dates and times on line 2.');
  expect(screen.queryByText(/of 1 on time/)).toBeNull();
  change('Late allowance (minutes)', '-1');
  expect(screen.getByRole('status').textContent).toContain('whole minutes');
});
