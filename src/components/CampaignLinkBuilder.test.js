import { fireEvent, render, screen } from '@testing-library/react';
import CampaignLinkBuilder from './CampaignLinkBuilder';

function change(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test('replaces old UTM values while retaining other query parameters and the fragment', () => {
  render(<CampaignLinkBuilder />);
  fireEvent.click(screen.getByRole('button', { name: 'Try example' }));
  change('Destination URL', 'https://example.com/shop?sku=123&sku=456&utm_source=old&utm_source=duplicate&utm_content=old#offers');
  change('Source', ' summer & friends ');
  change('Term (optional)', 'running shoes');

  const result = new URL(screen.getByLabelText('Campaign URL').value);
  expect(result.searchParams.getAll('sku')).toEqual(['123', '456']);
  expect(result.searchParams.getAll('utm_source')).toEqual(['summer & friends']);
  expect(result.searchParams.get('utm_term')).toBe('running shoes');
  expect(result.searchParams.has('utm_content')).toBe(false);
  expect(result.hash).toBe('#offers');
});

test('withholds results and disables copying for incomplete or invalid URLs', () => {
  render(<CampaignLinkBuilder />);
  fireEvent.click(screen.getByRole('button', { name: 'Try example' }));
  const output = screen.getByLabelText('Campaign URL');
  const copy = screen.getByRole('button', { name: 'Copy link' });
  expect(copy.disabled).toBe(false);

  change('Campaign', ' ');
  expect(output.value).toBe('');
  expect(copy.disabled).toBe(true);
  change('Campaign', 'test');
  change('Destination URL', 'javascript:alert(1)');
  expect(output.value).toBe('');
  expect(copy.disabled).toBe(true);
  change('Destination URL', 'https://name:password@example.com');
  expect(output.value).toBe('');
  expect(screen.getByRole('status').textContent).toContain('without login credentials');
});
