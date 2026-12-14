import { fireEvent, render, screen } from '@testing-library/react';
import LineSorter from './LineSorter';

test('sorts mixed-case and numbered lines, omitting blank lines', () => {
  render(<LineSorter />);
  fireEvent.change(screen.getByLabelText('Input lines'), { target: { value: ' Zebra\r\n item 10\r\n\r\nItem 2\r\napple ' } });
  const output = screen.getByLabelText('Sorted lines');
  expect(output.value).toBe('apple\nItem 2\nitem 10\nZebra');
  fireEvent.change(screen.getByLabelText('Sort order'), { target: { value: 'desc' } });
  expect(output.value).toBe('Zebra\nitem 10\nItem 2\napple');
});

test('keeps duplicates unless requested, then clears the list', () => {
  render(<LineSorter />);
  fireEvent.click(screen.getByText('Load example'));
  expect(screen.getByRole('status').textContent).toBe('4 lines');
  fireEvent.click(screen.getByLabelText('Remove exact duplicates'));
  expect(screen.getByLabelText('Sorted lines').value).toBe('Item 1\nItem 2\nItem 10');
  fireEvent.click(screen.getByText('Clear'));
  expect(screen.getByLabelText('Sorted lines').value).toBe('');
  expect(screen.getByText('Copy result').disabled).toBe(true);
});

test('copies the sorted result', async () => {
  const clipboard = { writeText: jest.fn().mockResolvedValue() };
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: clipboard });
  try {
    render(<LineSorter />);
    fireEvent.change(screen.getByLabelText('Input lines'), { target: { value: 'b\na' } });
    fireEvent.click(screen.getByText('Copy result'));
    await screen.findByText('Sorted lines copied.');
    expect(clipboard.writeText).toHaveBeenCalledWith('a\nb');
  } finally {
    if (original) Object.defineProperty(navigator, 'clipboard', original);
    else delete navigator.clipboard;
  }
});
