import { fireEvent, render, screen } from '@testing-library/react';
import BusinessDayPlanner from './BusinessDayPlanner';

function change(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test('calculates a deadline across a weekend and an excluded holiday', () => {
  render(<BusinessDayPlanner />);
  fireEvent.click(screen.getByRole('button', { name: 'Try example' }));
  const status = screen.getByRole('status');
  expect(status.querySelector('time').dateTime).toBe('2027-01-01');
  expect(status.textContent).toContain('8 calendar days');

  change('Holidays (optional)', '2026-12-25, 2026-12-25\n2027-01-01');
  expect(status.querySelector('time').dateTime).toBe('2027-01-04');
});

test('counts days after the start date and honors an alternate weekend', () => {
  render(<BusinessDayPlanner />);
  change('Start date', '2026-12-24');
  change('Business days after start', '1');
  change('Weekend days', 'fri-sat');
  const status = screen.getByRole('status');
  expect(status.querySelector('time').dateTime).toBe('2026-12-27');
  expect(status.textContent).toContain('3 calendar days');
  change('Weekend days', 'sat-sun');
  expect(status.querySelector('time').dateTime).toBe('2026-12-25');
});

test('rejects impossible holiday dates and deadlines outside the supported years', () => {
  render(<BusinessDayPlanner />);
  change('Start date', '2026-02-27');
  change('Holidays (optional)', '2026-02-30');
  const status = screen.getByRole('status');
  expect(status.textContent).toContain('Enter valid holiday dates');
  change('Holidays (optional)', '');
  change('Start date', '9999-12-31');
  expect(status.textContent).toContain('deadline is beyond year 9999');
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(status.textContent).toContain('Enter a start date');
});
