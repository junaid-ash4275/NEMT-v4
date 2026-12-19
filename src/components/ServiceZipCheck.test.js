import { fireEvent, render, screen, within } from '@testing-library/react';
import ServiceZipCheck from './ServiceZipCheck';

function change(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test('preserves leading zeroes and matches ZIP+4 against the five-digit coverage list', () => {
  render(<ServiceZipCheck />);
  fireEvent.click(screen.getByRole('button', { name: 'Load ZIP example' }));
  const results = within(screen.getByRole('status'));
  expect(results.getByRole('heading', { name: 'In service area: 2' })).toBeTruthy();
  expect(results.getByText('02108-1234, 02109')).toBeTruthy();
  expect(results.getByRole('heading', { name: 'Outside service area: 1' })).toBeTruthy();
  expect(results.getByText('02116')).toBeTruthy();
  expect(results.getByRole('heading', { name: 'Invalid trip ZIPs: 1' })).toBeTruthy();
  expect(results.getByText('2108')).toBeTruthy();
});

test('withholds results if the list is empty or contains a malformed ZIP', () => {
  render(<ServiceZipCheck />);
  change('Trip ZIPs', '02108');
  expect(screen.getByRole('status').textContent).toContain('Add both lists');
  change('Service-area ZIPs', '02108, 2108');
  expect(screen.getByRole('status').textContent).toContain('Fix service-area ZIPs');
  expect(screen.queryByRole('heading', { name: 'In service area: 1' })).toBeNull();
  change('Service-area ZIPs', '02108-0001, 02108; 10001');
  expect(screen.getByRole('heading', { name: 'In service area: 1' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Clear ZIPs' }));
  expect(screen.getByLabelText('Trip ZIPs').value).toBe('');
  expect(screen.getByLabelText('Service-area ZIPs').value).toBe('');
});
