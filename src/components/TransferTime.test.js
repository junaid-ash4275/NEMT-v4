import { fireEvent, render, screen } from '@testing-library/react';
import TransferTime from './TransferTime';

function change(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test('accounts for binary file units and byte-based transfer rates', () => {
  render(<TransferTime />);
  const result = screen.getByRole('status', { name: 'Estimated time' });
  expect(result.textContent).toBe('6 min 40 s');

  change('File size', '1');
  change('File size unit', 'GiB');
  change('Transfer speed', '8');
  expect(result.textContent).toBe('17 min 54 s');

  change('Transfer speed unit', 'MB/s');
  expect(result.textContent).toBe('2 min 14 s');
});

test('preserves subsecond results and rejects zero or missing speed', () => {
  render(<TransferTime />);
  const result = screen.getByRole('status', { name: 'Estimated time' });
  change('File size', '1');
  change('File size unit', 'MB');
  expect(result.textContent).toBe('Less than 1 second');
  change('Transfer speed', '0');
  expect(result.textContent).toBe('Use positive values for file size and transfer speed.');
  change('Transfer speed', '');
  expect(result.textContent).toBe('Enter a file size and transfer speed.');
});
