import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

const STORAGE_KEY = 'digest-bench-v1';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2';
const MAX_CHARS = 200000;
const MAX_FILE_BYTES = 8 * 1024 * 1024;
const SAMPLE = 'The quick brown fox jumps over the lazy dog';

const ALGORITHMS = [
  { id: 'SHA-1', label: 'SHA-1', hint: '160-bit, legacy' },
  { id: 'SHA-256', label: 'SHA-256', hint: 'common checksum' },
  { id: 'SHA-384', label: 'SHA-384', hint: 'stronger SHA-2' },
  { id: 'SHA-512', label: 'SHA-512', hint: '512-bit digest' },
];

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return {
      format: data.format === 'base64' ? 'base64' : 'hex',
      upper: data.upper === true,
    };
  } catch {
    return null;
  }
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const step = 0x8000;
  for (let index = 0; index < bytes.length; index += step) {
    binary += String.fromCharCode(...bytes.subarray(index, index + step));
  }
  return btoa(binary);
}

function normalizeExpected(value) {
  return value.trim().replace(/^0x/i, '').replace(/[\s:]/g, '');
}

function findMatch(expected, digests) {
  const normalized = normalizeExpected(expected);
  if (!normalized || !digests.length) return null;
  if (/^[0-9a-f]+$/i.test(normalized)) {
    const hit = digests.find((digest) => digest.hex === normalized.toLowerCase());
    return hit ? { label: hit.label, encoding: 'hex' } : { label: null, encoding: 'hex' };
  }
  const stripped = normalized.replace(/=+$/, '');
  const hit = digests.find((digest) => digest.base64.replace(/=+$/, '') === stripped);
  return hit ? { label: hit.label, encoding: 'Base64' } : { label: null, encoding: 'Base64' };
}

export default function DigestBench() {
  const labelId = useId();
  const fileRef = useRef(null);
  const readGeneration = useRef(0);
  const saved = useMemo(() => loadSaved(), []);
  const [text, setText] = useState('');
  const [source, setSource] = useState('text');
  const [file, setFile] = useState(null);
  const [format, setFormat] = useState(saved?.format ?? 'hex');
  const [upper, setUpper] = useState(saved?.upper ?? false);
  const [expected, setExpected] = useState('');
  const [status, setStatus] = useState('');
  const [digests, setDigests] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ format, upper }));
    } catch {
      // Preference storage can fail in private mode. Digests still work.
    }
  }, [format, upper]);

  const fileBuffer = file?.buffer ?? null;
  const byteLength = useMemo(() => {
    if (source === 'file') return fileBuffer ? fileBuffer.byteLength : 0;
    return new TextEncoder().encode(text).byteLength;
  }, [source, fileBuffer, text]);
  const hasPayload = source === 'text' || fileBuffer !== null;

  useEffect(() => {
    if (source === 'file' && !fileBuffer) {
      setDigests([]);
      setBusy(false);
      setError('');
      return undefined;
    }

    if (!window.crypto?.subtle) {
      setDigests([]);
      setBusy(false);
      setError('Digests need a secure page, such as localhost or https.');
      return undefined;
    }

    const payload = source === 'file' ? fileBuffer : new TextEncoder().encode(text);
    let cancelled = false;
    setDigests([]);
    setBusy(true);
    setError('');

    Promise.all(ALGORITHMS.map(async (algorithm) => {
      const hash = await window.crypto.subtle.digest(algorithm.id, payload);
      return { ...algorithm, hex: toHex(hash), base64: toBase64(hash) };
    }))
      .then((results) => {
        if (cancelled) return;
        setDigests(results);
        setBusy(false);
      })
      .catch(() => {
        if (cancelled) return;
        setDigests([]);
        setBusy(false);
        setError('This browser could not finish the digest.');
      });

    return () => {
      cancelled = true;
    };
  }, [text, source, fileBuffer]);

  const match = useMemo(() => findMatch(expected, digests), [expected, digests]);

  const shown = (digest) => {
    if (format === 'base64') return digest.base64;
    return upper ? digest.hex.toUpperCase() : digest.hex;
  };

  const copyValue = async (value, label) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setStatus(`Copied ${label}.`);
    } catch {
      setStatus('Clipboard write is blocked. Select the digest and copy it manually.');
    }
  };

  const copyAll = () => {
    if (!digests.length) return;
    const block = digests.map((digest) => `${digest.label}: ${shown(digest)}`).join('\n');
    copyValue(block, 'every digest');
  };

  const readFile = (nextFile) => {
    if (!nextFile) return;
    if (nextFile.size > MAX_FILE_BYTES) {
      setStatus(`Keep files at or under ${formatBytes(MAX_FILE_BYTES)} so the page stays responsive.`);
      return;
    }
    const generation = readGeneration.current + 1;
    readGeneration.current = generation;
    const reader = new FileReader();
    reader.onload = () => {
      if (generation !== readGeneration.current) return;
      if (!(reader.result instanceof ArrayBuffer)) {
        setStatus('That file could not be read.');
        return;
      }
      setFile({
        name: nextFile.name,
        size: nextFile.size,
        type: nextFile.type || 'unknown',
        buffer: reader.result,
      });
      setSource('file');
      setStatus(`${nextFile.name} is ready to hash.`);
      setError('');
    };
    reader.onerror = () => setStatus('That file could not be read.');
    reader.readAsArrayBuffer(nextFile);
  };

  const loadSample = () => {
    setText(SAMPLE);
    setSource('text');
    setExpected('');
    setStatus('Sample loaded. Its SHA-256 begins with d7a8fbb3.');
  };

  const clearAll = () => {
    setText('');
    setFile(null);
    setSource('text');
    setExpected('');
    setStatus('');
    setError('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const checkLabel = busy || !expected.trim() || !digests.length
    ? '—'
    : match?.label || 'No match';

  const statCards = [
    { label: 'Bytes', value: hasPayload ? formatBytes(byteLength) : '—' },
    { label: source === 'file' ? 'File' : 'Characters', value: source === 'file' ? (file ? '1' : '—') : (text.length ? String(text.length) : '0') },
    { label: 'Format', value: format === 'base64' ? 'Base64' : (upper ? 'HEX' : 'hex') },
    { label: 'Check', value: checkLabel },
  ];

  return (
    <section aria-labelledby={labelId} className="max-w-7xl mx-auto my-12 p-6 md:p-8 bg-white rounded-3xl shadow-[0_20px_50px_rgba(2,132,199,0.08)] border border-gray-100 overflow-hidden relative">
      <div aria-hidden="true" className="absolute top-0 right-0 w-96 h-96 bg-sky-50 rounded-full blur-3xl opacity-70 -mr-32 -mt-32 pointer-events-none" />
      <div aria-hidden="true" className="absolute bottom-0 left-0 w-80 h-80 bg-cyan-50 rounded-full blur-3xl opacity-60 -ml-24 -mb-24 pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-gray-100 gap-4">
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-tr from-sky-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-sky-600/20">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9h16" />
              <path d="M4 15h16" />
              <path d="M10 3 8 21" />
              <path d="M16 3 14 21" />
            </svg>
          </div>
          <div>
            <h2 id={labelId} className="text-3xl font-extrabold text-gray-900 tracking-tight">Digest Bench</h2>
            <p className="text-gray-500 text-sm font-medium mt-0.5">SHA checksums for text and files, computed in the browser</p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start shrink-0">
          <button type="button" onClick={loadSample} className={`rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-bold text-sky-700 active:scale-95 transition-all ${FOCUS}`}>
            Sample
          </button>
          <button type="button" onClick={clearAll} className={`rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-500 active:scale-95 transition-all ${FOCUS}`}>
            Clear
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-3 min-w-0">
            <div className={`text-lg sm:text-2xl font-black truncate ${card.label === 'Check' && match?.label ? 'text-emerald-700' : card.label === 'Check' && expected.trim() && digests.length ? 'text-rose-700' : 'text-sky-950'}`}>
              {card.value}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-sky-800/80">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        <div className="lg:col-span-5 min-w-0 space-y-4">
          <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4 md:p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-gray-600">Source</h3>
              <div className="flex rounded-xl border border-gray-200 bg-white p-1" role="group" aria-label="Digest source">
                {['text', 'file'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={source === mode}
                    onClick={() => { setSource(mode); setStatus(''); }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition-all ${source === mode ? 'bg-sky-600 text-white' : `text-gray-500 ${FOCUS}`}`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {source === 'text' ? (
              <>
                <label htmlFor={`${labelId}-source`} className="sr-only">Text to hash</label>
                <textarea
                  id={`${labelId}-source`}
                  value={text}
                  onChange={(event) => {
                    setText(event.target.value.slice(0, MAX_CHARS));
                    setStatus('');
                  }}
                  placeholder="Paste text to hash. An empty field hashes the empty string."
                  spellCheck={false}
                  rows={6}
                  className={`mt-3 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-mono leading-6 text-gray-800 resize-y outline-none ${FOCUS}`}
                />
                <p className="mt-2 text-xs font-medium text-gray-400">
                  Hashed as UTF-8, including spaces and line breaks. {text.length}/{MAX_CHARS}
                </p>
              </>
            ) : (
              <div
                onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
                onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  readFile(event.dataTransfer.files?.[0]);
                }}
                className={`mt-3 rounded-xl border border-dashed px-4 py-8 text-center ${dragging ? 'border-sky-400 bg-sky-50' : 'border-gray-200 bg-white'}`}
              >
                <p className="text-sm font-semibold text-gray-700">
                  {file ? file.name : 'Drop a file here'}
                </p>
                <p className="mt-1 text-xs font-medium text-gray-400">
                  {file ? `${formatBytes(file.size)} · ${file.type}` : `Up to ${formatBytes(MAX_FILE_BYTES)}. The file stays on this device.`}
                </p>
                <label className={`mt-4 inline-flex cursor-pointer rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-bold text-sky-700 ${FOCUS}`}>
                  Choose file
                  <input
                    ref={fileRef}
                    type="file"
                    className="sr-only"
                    onChange={(event) => {
                      readFile(event.target.files?.[0]);
                      event.target.value = '';
                    }}
                  />
                </label>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-4 md:p-5">
            <label htmlFor={`${labelId}-expected`} className="text-sm font-semibold text-gray-600">Expected digest</label>
            <input
              id={`${labelId}-expected`}
              value={expected}
              onChange={(event) => { setExpected(event.target.value); setStatus(''); }}
              placeholder="Paste a hex or Base64 checksum to compare"
              spellCheck={false}
              autoComplete="off"
              className={`mt-3 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-mono text-gray-800 outline-none ${FOCUS}`}
            />
            <p className={`mt-3 text-sm font-semibold ${!busy && match?.label ? 'text-emerald-700' : !busy && expected.trim() && digests.length ? 'text-rose-700' : 'text-gray-400'}`}>
              {busy
                ? 'Updating digests…'
                : !digests.length && source === 'file'
                  ? 'Choose a file to compare against.'
                  : !expected.trim()
                    ? 'Spaces, colons, and a 0x prefix are ignored.'
                    : match?.label
                      ? `Matches ${match.label} ${match.encoding}.`
                      : `Does not match any ${match?.encoding || ''} digest.`}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 min-w-0 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Digests</h3>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl border border-gray-200 bg-white p-1" role="group" aria-label="Digest encoding">
                {['hex', 'base64'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={format === mode}
                    onClick={() => setFormat(mode)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${format === mode ? 'bg-sky-600 text-white' : `text-gray-500 ${FOCUS}`}`}
                  >
                    {mode === 'hex' ? 'Hex' : 'Base64'}
                  </button>
                ))}
              </div>
              <label className={`flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 ${format === 'base64' ? 'opacity-40' : ''}`}>
                <input
                  type="checkbox"
                  checked={upper}
                  disabled={format === 'base64'}
                  onChange={(event) => setUpper(event.target.checked)}
                  className={`h-4 w-4 rounded border-gray-300 text-sky-600 ${FOCUS}`}
                />
                Uppercase
              </label>
              <button
                type="button"
                onClick={copyAll}
                disabled={!digests.length || busy}
                className={`rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-xs font-bold text-sky-700 disabled:opacity-40 active:scale-95 transition-all ${FOCUS}`}
              >
                Copy all
              </button>
            </div>
          </div>

          <ul className="grid grid-cols-1 gap-3">
            {ALGORITHMS.map((algorithm) => {
              const digest = digests.find((item) => item.id === algorithm.id);
              const value = !busy && digest ? shown(digest) : '';
              const matched = !busy && match?.label === algorithm.label;
              return (
                <li key={algorithm.id} className={`rounded-2xl border bg-white p-4 min-w-0 ${matched ? 'border-emerald-300 ring-1 ring-emerald-200' : 'border-gray-100'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-gray-900">{algorithm.label}</div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{algorithm.hint}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyValue(value, algorithm.label)}
                      disabled={!value}
                      className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-sky-700 hover:bg-sky-50 disabled:opacity-40 ${FOCUS}`}
                    >
                      Copy
                    </button>
                  </div>
                  <p className="mt-3 break-all font-mono text-sm leading-6 text-sky-950">
                    {busy ? 'Hashing…' : (value || '—')}
                  </p>
                </li>
              );
            })}
          </ul>

          {error ? <p className="text-xs font-medium text-rose-700">{error}</p> : null}
          <p role="status" className="min-h-5 text-xs font-medium text-sky-700">{status}</p>
          <p className="text-xs leading-relaxed text-gray-500">
            Nothing is uploaded. A trailing newline or a different file byte changes the digest, which is how you can confirm a download matches a published checksum.
          </p>
        </div>
      </div>
    </section>
  );
}
