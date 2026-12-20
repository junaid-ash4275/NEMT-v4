import { fireEvent, render, screen } from '@testing-library/react';
import FuelRangePlanner from './FuelRangePlanner';

function change(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test('estimates metric range after subtracting the chosen reserve', () => {
  render(<FuelRangePlanner />);
  fireEvent.click(screen.getByRole('button', { name: 'Try example' }));
  const status = screen.getByRole('status');
  expect(status.textContent).toContain('312.5 km');
  expect(status.textContent).toContain('25 L of fuel above reserve');

  change('Reserve (%)', '60');
  expect(status.textContent).toContain('0 km');
  expect(status.textContent).toContain('at or below your chosen reserve');
});

test('uses the US gallons and miles-per-gallon calculation and clears unit-dependent inputs', () => {
  render(<FuelRangePlanner />);
  fireEvent.click(screen.getByRole('button', { name: 'Try example' }));
  change('Measurement system', 'us');
  expect(screen.getByLabelText('Tank capacity (US gal)').value).toBe('');
  change('Tank capacity (US gal)', '15');
  change('Fuel economy (mpg (US))', '30');
  change('Fuel level (%)', '50');
  expect(screen.getByRole('status').textContent).toContain('180 mi');
});

test('withholds estimates for zero economy and percentages outside the tank range', () => {
  render(<FuelRangePlanner />);
  fireEvent.click(screen.getByRole('button', { name: 'Try example' }));
  const status = screen.getByRole('status');
  change('Fuel economy (L/100 km)', '0');
  expect(status.textContent).toContain('must be positive numbers');
  change('Fuel economy (L/100 km)', '8');
  change('Fuel level (%)', '101');
  expect(status.textContent).toContain('between 0 and 100%');
});
