import { fireEvent, render, screen, within } from '@testing-library/react';
import DuplicateTripCheck from './DuplicateTripCheck';

function paste(value) {
  fireEvent.change(screen.getByLabelText('Trip IDs'), { target: { value } });
}

test('keeps leading zeros and original line numbers while skipping blanks and trimming spaces', () => {
  render(<DuplicateTripCheck />);
  paste(' 0012 \r\n\n12\n0012\n0012');
  const status = screen.getByRole('status');
  expect(status.textContent).toContain('Entries: 4');
  expect(status.textContent).toContain('Distinct IDs: 2');
  expect(status.textContent).toContain('Extra entries: 2');
  const row = screen.getByRole('row', { name: /0012/ });
  expect(within(row).getByText('1, 4, 5')).toBeTruthy();
  expect(within(row).getByText('3')).toBeTruthy();
});

test('matches case only when requested and removes outdated rows on edits', () => {
  render(<DuplicateTripCheck />);
  paste('Ab-1\nab-1');
  expect(screen.getByRole('status').textContent).toContain('No repeated IDs');
  fireEvent.click(screen.getByLabelText('Ignore case'));
  expect(screen.getByRole('rowheader', { name: 'Ab-1' })).toBeTruthy();
  paste('Ab-1\nab-2');
  expect(screen.queryByRole('table')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Clear trip IDs' }));
  expect(screen.getByLabelText('Trip IDs').value).toBe('');
  expect(screen.getByLabelText('Ignore case').checked).toBe(false);
});
