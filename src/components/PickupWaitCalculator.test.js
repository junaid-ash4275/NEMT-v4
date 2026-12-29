import { fireEvent, render, screen } from '@testing-library/react';
import PickupWaitCalculator from './PickupWaitCalculator';

function change(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function startExample() {
  render(<PickupWaitCalculator />);
  fireEvent.click(screen.getByRole('button', { name: 'Try overnight example' }));
}

test('excludes early arrival from the overnight wait and deducts grace once', () => {
  startExample();
  expect(screen.getByText('27 min')).toBeTruthy();
  expect(screen.getByText('17 min')).toBeTruthy();
  expect(screen.getByText('7 min')).toBeTruthy();
});

test('starts at actual arrival when late and clamps the excess to zero', () => {
  startExample();
  change('Vehicle arrival', '2026-12-29T00:05');
  expect(screen.getAllByText('7 min')).toHaveLength(2);
  expect(screen.getByText('0 min')).toBeTruthy();
  change('Scheduled pickup', '2026-12-29T00:15');
  expect(screen.getAllByText('0 min')).toHaveLength(2);
});

test('removes prior totals for invalid input and restores the initial prompt on reset', () => {
  startExample();
  change('Boarding started', '2026-12-28T00:12');
  const status = screen.getByRole('status');
  expect(status.textContent).toContain('Boarding must be at or after arrival');
  expect(screen.queryByText('Time on site')).toBeNull();
  change('Grace period (minutes)', '0.5');
  expect(status.textContent).toContain('whole minutes');
  fireEvent.click(screen.getByRole('button', { name: 'Reset wait calculator' }));
  expect(status.textContent).toContain('Enter all three times');
});
