import { fireEvent, render, screen } from '@testing-library/react';
import PercentageCalculator from './PercentageCalculator';

function enter(label, value) {
  fireEvent.change(screen.getByRole('spinbutton', { name: label }), { target: { value } });
}

test('calculates a percentage of a value, including zero', () => {
  render(<PercentageCalculator />);
  enter('Percentage (%)', '12.5');
  enter('Value', '80');
  expect(screen.getByRole('status', { name: 'Result' }).textContent).toBe('10');
  enter('Value', '0');
  expect(screen.getByRole('status', { name: 'Result' }).textContent).toBe('0');
});

test('clears the previous calculation and rejects a zero whole', () => {
  render(<PercentageCalculator />);
  enter('Percentage (%)', '50');
  enter('Value', '10');
  fireEvent.change(screen.getByLabelText('Calculation'), { target: { value: 'share' } });
  const output = screen.getByRole('status', { name: 'Result' });
  expect(output.textContent).toBe('Enter both values.');
  enter('Part', '3');
  enter('Whole', '0');
  expect(output.textContent).toBe('The whole must be nonzero.');
  enter('Whole', '12');
  expect(output.textContent).toBe('25%');
});

test('shows the direction of change for positive and negative starting values', () => {
  render(<PercentageCalculator />);
  fireEvent.change(screen.getByLabelText('Calculation'), { target: { value: 'change' } });
  enter('New value', '60');
  enter('Original value', '80');
  const output = screen.getByRole('status', { name: 'Result' });
  expect(output.textContent).toBe('-25%');
  enter('Original value', '-80');
  enter('New value', '-60');
  expect(output.textContent).toBe('25%');
  enter('Original value', '0');
  expect(output.textContent).toBe('The original value must be nonzero.');
});
