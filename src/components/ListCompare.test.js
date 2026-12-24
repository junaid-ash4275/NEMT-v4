import { fireEvent, render, screen } from '@testing-library/react';
import ListCompare from './ListCompare';

function enter(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test('partitions unique lines while preserving order and leading zeros', () => {
  render(<ListCompare />);
  enter('List A', ' 02108 \r\n02109\n\n02108\n02110');
  enter('List B', '02110\n02108\n02111\n02111');
  expect(screen.getByLabelText('In both lists').value).toBe('02108\n02110');
  fireEvent.click(screen.getByRole('button', { name: 'Only in A (1)' }));
  expect(screen.getByLabelText('Only in A').value).toBe('02109');
  fireEvent.click(screen.getByRole('button', { name: 'Only in B (1)' }));
  expect(screen.getByLabelText('Only in B').value).toBe('02111');
});

test('case-insensitive matching keeps the first spelling in list A', () => {
  render(<ListCompare />);
  enter('List A', 'Van A\nVAN A');
  enter('List B', 'van a');
  const output = screen.getByLabelText('In both lists');
  expect(output.value).toBe('');
  fireEvent.click(screen.getByLabelText('Ignore case'));
  expect(output.value).toBe('Van A');
  fireEvent.click(screen.getByRole('button', { name: 'Clear lists' }));
  expect(output.value).toBe('');
  expect(screen.getByRole('button', { name: 'Copy result' }).disabled).toBe(true);
});
