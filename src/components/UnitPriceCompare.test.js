import { fireEvent, render, screen, within } from '@testing-library/react';
import UnitPriceCompare from './UnitPriceCompare';

function enter(group, label, value) {
  fireEvent.change(within(screen.getByRole('group', { name: group })).getByLabelText(label), {
    target: { value },
  });
}

test('compares packages measured in grams and kilograms on the same basis', () => {
  render(<UnitPriceCompare />);
  fireEvent.change(screen.getByLabelText('Compare by'), { target: { value: 'weight' } });
  enter('Package A', 'Package price', '3');
  enter('Package A', 'Quantity', '500');
  enter('Package A', 'Unit', 'g');
  enter('Package B', 'Package price', '5');
  enter('Package B', 'Quantity', '1');

  const result = screen.getByRole('status');
  expect(result.textContent).toContain('Package B costs less per kg.');
  expect(within(result).getByText('6 per kg')).toBeTruthy();
  expect(within(result).getByText('5 per kg')).toBeTruthy();

  enter('Package B', 'Package price', '6');
  expect(result.textContent).toContain('Both packages have the same unit price.');
});

test('accepts free packages and withholds comparisons for invalid item counts', () => {
  render(<UnitPriceCompare />);
  enter('Package A', 'Package price', '0');
  enter('Package A', 'Item count', '2');
  enter('Package B', 'Package price', '4');
  enter('Package B', 'Item count', '2');

  const result = screen.getByRole('status');
  expect(result.textContent).toContain('Package A costs less per item.');
  expect(within(result).getByText('0 per item')).toBeTruthy();

  enter('Package A', 'Item count', '1.5');
  expect(result.textContent).toContain('positive whole item count');
  enter('Package A', 'Item count', '0');
  expect(result.textContent).toContain('positive whole item count');
});
