import { useId, useMemo, useState } from 'react';

const fieldClass = 'mt-1 w-full rounded-lg border border-gray-300 bg-gray-50 p-3 font-mono text-sm text-gray-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-200';

function encodeText(input, urlSafe) {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  const encoded = btoa(binary);
  return urlSafe ? encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : encoded;
}

function decodeText(input, urlSafe) {
  const compact = input.replace(/\s/g, '');
  const alphabet = urlSafe ? /^[A-Za-z0-9_-]*={0,2}$/ : /^[A-Za-z0-9+/]*={0,2}$/;
  if (!alphabet.test(compact)) return { error: 'Invalid characters for the selected Base64 format.' };

  const normalized = compact.replace(/-/g, '+').replace(/_/g, '/');
  const unpadded = normalized.replace(/=+$/, '');
  if (unpadded.length % 4 === 1 || (normalized !== unpadded && normalized.length % 4 !== 0)) {
    return { error: 'Invalid Base64 length or padding.' };
  }

  const binary = atob(unpadded.padEnd(Math.ceil(unpadded.length / 4) * 4, '='));
  if (btoa(binary).replace(/=+$/, '') !== unpadded) return { error: 'Invalid Base64 padding bits.' };

  try {
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return { output: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes) };
  } catch {
    return { error: 'The decoded bytes are not valid UTF-8 text.' };
  }
}

function convert(input, mode, urlSafe) {
  if (!input) return { output: '' };
  try {
    return mode === 'encode' ? { output: encodeText(input, urlSafe) } : decodeText(input, urlSafe);
  } catch {
    return { error: 'Unable to convert this input.' };
  }
}

export default function Base64TextConverter() {
  const id = useId();
  const [mode, setMode] = useState('encode');
  const [format, setFormat] = useState('standard');
  const [input, setInput] = useState('');
  const [copyStatus, setCopyStatus] = useState(null);
  const result = useMemo(() => convert(input, mode, format === 'url'), [input, mode, format]);
  const output = result.output || '';

  function useOutput() {
    setInput(output);
    setMode((previous) => previous === 'encode' ? 'decode' : 'encode');
    setCopyStatus(null);
  }

  async function copyOutput() {
    try {
      await navigator.clipboard.writeText(output);
      setCopyStatus({ output, message: 'Output copied.' });
    } catch {
      setCopyStatus({ output, message: 'Clipboard unavailable. Select and copy the output manually.' });
    }
  }

  return (
    <section aria-labelledby={`${id}-title`}
      className="m-5 rounded-2xl bg-gradient-to-br from-teal-700 via-cyan-600 to-sky-700 p-5 shadow-2xl sm:p-8">
      <div className="mx-auto max-w-3xl rounded-xl bg-white p-5 text-gray-800 shadow-xl sm:p-8">
        <header className="mb-5">
          <h2 id={`${id}-title`} className="text-3xl font-bold text-teal-800">Base64 Text Converter</h2>
          <p className="mt-1 text-sm text-gray-600">Encode and decode UTF-8 text in standard or URL-safe Base64.</p>
        </header>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Operation
            <select className={fieldClass} value={mode} onChange={(event) => { setMode(event.target.value); setCopyStatus(null); }}>
              <option value="encode">Encode text</option>
              <option value="decode">Decode Base64</option>
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Format
            <select className={fieldClass} value={format} onChange={(event) => { setFormat(event.target.value); setCopyStatus(null); }}>
              <option value="standard">Standard</option>
              <option value="url">URL-safe</option>
            </select>
          </label>
        </div>
        <p className="mt-3 text-sm text-gray-600">URL-safe encoding omits padding. Decoding accepts optional padding and whitespace.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Input
            <textarea className={fieldClass} rows={6} spellCheck={false} value={input}
              onChange={(event) => { setInput(event.target.value); setCopyStatus(null); }} />
          </label>
          <label className="block text-sm font-semibold">
            Output
            <textarea className={fieldClass} rows={6} readOnly value={output} onFocus={(event) => event.target.select()} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={!output} onClick={copyOutput}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50">Copy output</button>
          <button type="button" disabled={!output} onClick={useOutput}
            className="rounded-lg border border-teal-200 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50">Reverse conversion</button>
          <button type="button" onClick={() => { setInput(''); setCopyStatus(null); }}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold hover:bg-gray-100">Clear</button>
        </div>
        <p role="status" className={`mt-3 text-sm ${result.error ? 'text-red-800' : 'text-gray-600'}`}>
          {result.error || (copyStatus?.output === output ? copyStatus.message : '')}
        </p>
      </div>
    </section>
  );
}
