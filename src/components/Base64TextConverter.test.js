import { fireEvent, render, screen } from '@testing-library/react';
import { TextDecoder, TextEncoder } from 'util';
import Base64TextConverter from './Base64TextConverter';

global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

function change(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

test('encodes a Unicode string and reverses the conversion without loss', () => {
  render(<Base64TextConverter />);
  change('Input', 'Hello 🌍');
  const output = screen.getByLabelText('Output');
  expect(output.value).toBe('SGVsbG8g8J+MjQ==');
  fireEvent.click(screen.getByRole('button', { name: 'Reverse conversion' }));
  expect(output.value).toBe('Hello 🌍');
});

test('supports URL-safe encoding and wrapped input with optional padding', () => {
  render(<Base64TextConverter />);
  change('Format', 'url');
  change('Input', 'Hello 🌍');
  const output = screen.getByLabelText('Output');
  expect(output.value).toBe('SGVsbG8g8J-MjQ');
  change('Operation', 'decode');
  change('Input', 'SGVsbG8g\n8J-MjQ==');
  expect(output.value).toBe('Hello 🌍');
});

test('rejects malformed Base64 and invalid UTF-8 bytes', () => {
  render(<Base64TextConverter />);
  change('Operation', 'decode');
  const output = screen.getByLabelText('Output');
  for (const input of ['a', 'a===', 'Zm8=', 'Zh==', '/w==']) {
    change('Input', input);
    if (input === 'Zm8=') {
      expect(output.value).toBe('fo');
    } else {
      expect(output.value).toBe('');
      expect(screen.getByRole('status').textContent).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Copy output' }).disabled).toBe(true);
    }
  }
});
