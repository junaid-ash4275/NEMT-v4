import { fireEvent, render, screen } from '@testing-library/react';
import PickupBufferCheck from './PickupBufferCheck';

const set = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

test('distinguishes a tight pickup from an exact fit and spare time', () => {
  render(<PickupBufferCheck />);
  set('Previous trip ends', '09:00');
  set('Scheduled pickup', '09:34');
  set('Drive to pickup (minutes)', '25');
  const status = screen.getByRole('status');
  expect(status.textContent).toContain('1 minute short.');
  expect(status.textContent).toContain('09:35 (same day)');
  set('Scheduled pickup', '09:35');
  expect(status.textContent).toContain('Fits exactly');
  set('Scheduled pickup', '09:41');
  expect(status.textContent).toContain('6 minutes to spare.');
});

test('makes midnight explicit and resets the example', () => {
  render(<PickupBufferCheck />);
  fireEvent.click(screen.getByRole('button', { name: 'Try midnight example' }));
  const status = screen.getByRole('status');
  expect(status.textContent).toContain('5 minutes to spare.');
  expect(status.textContent).toContain('00:20 (next day)');
  set('Pickup day', '0');
  expect(status.textContent).toContain('Pickup is before the previous trip ends');
  fireEvent.click(screen.getByRole('button', { name: 'Reset pickup check' }));
  expect(status.textContent).toContain('Enter both times');
});

test('accepts zero minutes but rejects invalid or missing durations', () => {
  render(<PickupBufferCheck />);
  set('Previous trip ends', '09:00');
  set('Scheduled pickup', '09:00');
  set('Drive to pickup (minutes)', '0');
  set('Extra buffer (minutes)', '0');
  const status = screen.getByRole('status');
  expect(status.textContent).toContain('Fits exactly');
  for (const input of ['0.5', '-1', '721']) {
    set('Extra buffer (minutes)', input);
    expect(status.textContent).toContain('whole minutes from 0 to 720');
    expect(status.textContent).not.toContain('Earliest pickup');
  }
  set('Extra buffer (minutes)', '');
  expect(status.textContent).toContain('Enter both times');
});
