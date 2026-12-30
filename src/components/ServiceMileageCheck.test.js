import { fireEvent, render, screen } from '@testing-library/react';
import ServiceMileageCheck from './ServiceMileageCheck';

function enter(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function loadExample() {
  render(<ServiceMileageCheck />);
  fireEvent.click(screen.getByRole('button', { name: 'Load example trip' }));
}

test('compares the projected reading with the service threshold before, at and after it', () => {
  loadExample();
  expect(screen.getByText('45,000 mi')).toBeTruthy();
  expect(screen.getByText('45,012 mi')).toBeTruthy();
  expect(screen.getByText('30 miles remaining')).toBeTruthy();
  expect(screen.getByText('12 miles past due')).toBeTruthy();
  enter('Planned trip (miles)', '30');
  expect(screen.getByText('Due at this reading')).toBeTruthy();
  enter('Planned trip (miles)', '29');
  expect(screen.getByText('1 mile remaining')).toBeTruthy();
});

test('shows an already overdue vehicle even with no planned driving', () => {
  loadExample();
  enter('Current odometer', '45001');
  enter('Planned trip (miles)', '0');
  expect(screen.getAllByText('1 mile past due')).toHaveLength(2);
});

test('withholds stale results for invalid readings, missing entries and zero intervals', () => {
  loadExample();
  const status = screen.getByRole('status');
  enter('Current odometer', '39999');
  expect(status.textContent).toContain('cannot be lower');
  expect(screen.queryByText('Projected odometer')).toBeNull();
  enter('Service interval (miles)', '0');
  expect(status.textContent).toContain('greater than zero');
  enter('Planned trip (miles)', '1.5');
  expect(status.textContent).toContain('whole, nonnegative miles');
  fireEvent.click(screen.getByRole('button', { name: 'Reset mileage check' }));
  expect(status.textContent).toContain('Enter all four values');
});
