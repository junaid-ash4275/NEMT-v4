import { fireEvent, render, screen } from '@testing-library/react';
import IPv4SubnetCalculator from './IPv4SubnetCalculator';

function enter(value) {
  fireEvent.change(screen.getByLabelText('IPv4 address and CIDR prefix'), { target: { value } });
}

test('calculates a conventional non-octet-aligned subnet', () => {
  render(<IPv4SubnetCalculator />);
  expect(screen.getByText('192.168.1.64/26')).toBeTruthy();
  expect(screen.getByText('255.255.255.192')).toBeTruthy();
  expect(screen.getByText('192.168.1.127')).toBeTruthy();
  expect(screen.getByText('192.168.1.65 – 192.168.1.126')).toBeTruthy();
  expect(screen.getByText('62')).toBeTruthy();
});

test('handles the /0, /31, and /32 boundary cases without signed overflow', () => {
  render(<IPv4SubnetCalculator />);
  enter('255.255.255.255/0');
  expect(screen.getByText('0.0.0.0/0')).toBeTruthy();
  expect(screen.getByText('4,294,967,296')).toBeTruthy();
  enter('255.255.255.255/31');
  expect(screen.getByText('255.255.255.254/31')).toBeTruthy();
  expect(screen.getByText('2')).toBeTruthy();
  expect(screen.getByRole('status').textContent).toContain('point-to-point');
  enter('255.255.255.255/32');
  expect(screen.getByText('255.255.255.255/32')).toBeTruthy();
  expect(screen.getByText('1')).toBeTruthy();
});

test('withholds results for invalid addresses or prefixes', () => {
  render(<IPv4SubnetCalculator />);
  for (const input of ['256.0.1.2/24', '10.1.2.3/33', '10.1.2/24', '10.1.2.3/-1']) {
    enter(input);
    expect(screen.getByRole('status').textContent).toContain('Enter four octets');
    expect(screen.queryByText('Network CIDR')).toBeNull();
  }
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(screen.getByRole('status').textContent).toContain('Enter an IPv4 address');
});
