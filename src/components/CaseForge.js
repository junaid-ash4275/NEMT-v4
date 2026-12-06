import React, { useEffect, useId, useMemo, useState } from 'react';

const STORAGE_KEY = 'case-forge-v1';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2';
const MAX_CHARS = 240;
const SAMPLE = 'getHTTPResponseCode';

const FORMATS = [
  { id: 'camel', label: 'camelCase', hint: 'variables, functions' },
  { id: 'pascal', label: 'PascalCase', hint: 'types, components' },
  { id: 'snake', label: 'snake_case', hint: 'python, ruby' },
  { id: 'screaming', label: 'SCREAMING_SNAKE', hint: 'constants' },
  { id: 'kebab', label: 'kebab-case', hint: 'urls, css, cli' },
  { id: 'train', label: 'Train-Case', hint: 'headers, titles' },
  { id: 'dot', label: 'dot.case', hint: 'namespaces' },
  { id: 'title', label: 'Title Case', hint: 'headings' },
  { id: 'sentence', label: 'Sentence case', hint: 'prose' },
  { id: 'lower', label: 'lower case', hint: 'plain text' },
  { id: 'upper', label: 'UPPER CASE', hint: 'labels' },
  { id: 'slash', label: 'slash/case', hint: 'paths' },
];

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return {
      text: typeof data.text === 'string' ? data.text.slice(0, MAX_CHARS) : '',
      acronyms: data.acronyms !== false,
    };
  } catch {
    return null;
  }
}

function tokenize(input) {
  const prepared = input
    .replace(/['’]/g, '')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Za-z])([0-9])/g, '$1 $2')
    .replace(/([0-9])([A-Za-z])/g, '$1 $2');

  return prepared
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((text) => ({
      text,
      acronym: text.length > 1 && text === text.toUpperCase() && /[A-Z]/.test(text),
    }));
}

function shape(word, { capital, acronyms }) {
  if (/^\d+$/.test(word.text)) return word.text;
  if (acronyms && word.acronym) return word.text.toUpperCase();
  const lower = word.text.toLowerCase();
  if (!capital) return lower;
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function convert(words, id, acronyms) {
  if (!words.length) return '';
  const cap = (word) => shape(word, { capital: true, acronyms });
  const lower = (word) => word.text.toLowerCase();
  const upper = (word) => word.text.toUpperCase();

  switch (id) {
    case 'camel':
      return words.map((word, index) => (
        index === 0 ? shape(word, { capital: false, acronyms: false }) : cap(word)
      )).join('');
    case 'pascal':
      return words.map(cap).join('');
    case 'snake':
      return words.map(lower).join('_');
    case 'screaming':
      return words.map(upper).join('_');
    case 'kebab':
      return words.map(lower).join('-');
    case 'train':
      return words.map(cap).join('-');
    case 'dot':
      return words.map(lower).join('.');
    case 'title':
      return words.map(cap).join(' ');
    case 'sentence':
      return words.map((word, index) => (
        index === 0 ? shape(word, { capital: true, acronyms: false }) : lower(word)
      )).join(' ');
    case 'lower':
      return words.map(lower).join(' ');
    case 'upper':
      return words.map(upper).join(' ');
    case 'slash':
      return words.map(lower).join('/');
    default:
      return '';
  }
}

function detectStyle(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return 'Waiting for text';
  if (/^[A-Z0-9]+(?:_[A-Z0-9]+)+$/.test(trimmed)) return 'SCREAMING_SNAKE';
  if (/^[a-z0-9]+(?:_[a-z0-9]+)+$/.test(trimmed)) return 'snake_case';
  if (/^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(trimmed)) return 'kebab-case';
  if (/^[A-Z][A-Za-z0-9]*(?:-[A-Z][A-Za-z0-9]*)+$/.test(trimmed)) return 'Train-Case';
  if (/^[a-z0-9]+(?:\.[a-z0-9]+)+$/.test(trimmed)) return 'dot.case';
  if (/^[a-z0-9]+(?:\/[a-z0-9]+)+$/.test(trimmed)) return 'slash/case';
  if (/\s/.test(trimmed)) {
    const parts = trimmed.split(/\s+/);
    if (parts.every((part) => part === part.toUpperCase() && /[A-Z]/.test(part))) return 'UPPER CASE';
    if (parts.every((part) => /^[A-Z0-9]/.test(part))) return 'Title Case';
    if (/^[A-Z]/.test(parts[0]) && parts.slice(1).every((part) => part === part.toLowerCase())) return 'Sentence case';
    return 'Plain text';
  }
  if (/^[a-z][a-z0-9]*(?:[A-Z][a-z0-9]*)+$/.test(trimmed)) return 'camelCase';
  if (/^[A-Z][a-z0-9]*(?:[A-Z][a-z0-9]*)+$/.test(trimmed)) return 'PascalCase';
  if (trimmed === trimmed.toLowerCase()) return 'lowercase';
  if (trimmed === trimmed.toUpperCase()) return 'UPPERCASE';
  return 'Mixed';
}

export default function CaseForge() {
  const labelId = useId();
  const saved = useMemo(() => loadSaved(), []);
  const [text, setText] = useState(saved?.text ?? '');
  const [acronyms, setAcronyms] = useState(saved?.acronyms ?? true);
  const [status, setStatus] = useState('');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ text, acronyms }));
  }, [text, acronyms]);

  const words = useMemo(() => tokenize(text), [text]);
  const results = useMemo(
    () => FORMATS.map((format) => ({ ...format, value: convert(words, format.id, acronyms) })),
    [words, acronyms],
  );
  const style = detectStyle(text);
  const acronymCount = words.filter((word) => word.acronym).length;

  const copyValue = async (value, label) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setStatus(`Copied ${label}.`);
    } catch {
      setStatus('Clipboard write is blocked. Select the result and copy it manually.');
    }
  };

  const copyAll = () => {
    const block = results.map((result) => `${result.label}: ${result.value}`).join('\n');
    copyValue(block, 'every case');
  };

  const loadSample = () => {
    setText(SAMPLE);
    setAcronyms(true);
    setStatus('Sample loaded. HTTP stays uppercase while the acronym option is on.');
  };

  const clearText = () => {
    setText('');
    setStatus('');
  };

  return (
    <section aria-labelledby={labelId} className="max-w-7xl mx-auto my-12 p-6 md:p-8 bg-white rounded-3xl shadow-[0_20px_50px_rgba(5,150,105,0.08)] border border-gray-100 overflow-hidden relative">
      <div aria-hidden="true" className="absolute top-0 right-0 w-96 h-96 bg-emerald-50 rounded-full blur-3xl opacity-70 -mr-32 -mt-32 pointer-events-none" />
      <div aria-hidden="true" className="absolute bottom-0 left-0 w-80 h-80 bg-teal-50 rounded-full blur-3xl opacity-60 -ml-24 -mb-24 pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-gray-100 gap-4">
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-600/20">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 7V4h3" />
              <path d="M20 7V4h-3" />
              <path d="M4 17v3h3" />
              <path d="M20 17v3h-3" />
              <path d="M8 12h8" />
              <path d="m14 9 3 3-3 3" />
            </svg>
          </div>
          <div>
            <h2 id={labelId} className="text-3xl font-extrabold text-gray-900 tracking-tight">Case Forge</h2>
            <p className="text-gray-500 text-sm font-medium mt-0.5">Turn any name into camelCase, snake_case, kebab-case, and the rest</p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start shrink-0">
          <button type="button" onClick={loadSample} className={`rounded-xl border border-emerald-200 bg-white px-4 py-2 text-sm font-bold text-emerald-700 active:scale-95 transition-all ${FOCUS}`}>
            Sample
          </button>
          <button type="button" onClick={clearText} className={`rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-500 active:scale-95 transition-all ${FOCUS}`}>
            Clear
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Words', value: words.length ? String(words.length) : '—' },
          { label: 'Characters', value: text.length ? String(text.length) : '—' },
          { label: 'Detected', value: style },
          { label: 'Acronyms', value: words.length ? String(acronymCount) : '—' },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 min-w-0">
            <div className="text-lg sm:text-2xl font-black text-emerald-950 truncate">{card.value}</div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-800/80">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        <div className="lg:col-span-5 min-w-0 space-y-4">
          <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4 md:p-5">
            <label htmlFor={`${labelId}-source`} className="text-sm font-semibold text-gray-600">Name or phrase</label>
            <textarea
              id={`${labelId}-source`}
              value={text}
              onChange={(event) => {
                setText(event.target.value.slice(0, MAX_CHARS));
                setStatus('');
              }}
              placeholder="user_id, getHTTPResponse, or a plain sentence"
              spellCheck={false}
              rows={4}
              className={`mt-3 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-mono leading-6 text-gray-800 resize-y outline-none ${FOCUS}`}
            />
            <p className="mt-2 text-xs font-medium text-gray-400">
              Spaces, underscores, hyphens, and camelCase boundaries all count as word breaks. {text.length}/{MAX_CHARS}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-4 md:p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Words found</h3>
              <label className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                <input
                  type="checkbox"
                  checked={acronyms}
                  onChange={(event) => { setAcronyms(event.target.checked); setStatus(''); }}
                  className={`h-4 w-4 rounded border-gray-300 text-emerald-600 ${FOCUS}`}
                />
                Keep acronyms
              </label>
            </div>
            {words.length ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {words.map((word, index) => (
                  <li key={`${word.text}-${index}`} className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-950">
                    {word.text}
                    {word.acronym ? <span className="ml-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600">acr</span> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm font-medium text-gray-400">
                Type a name to split it into words.
              </p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-gray-500">
              Short all-caps words such as HTTP and ID stay uppercase in PascalCase, Title Case, and Train-Case when the option is on. camelCase still starts with a lowercase word.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 min-w-0 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Converted names</h3>
            <button
              type="button"
              onClick={copyAll}
              disabled={!words.length}
              className={`rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 disabled:opacity-40 active:scale-95 transition-all ${FOCUS}`}
            >
              Copy all
            </button>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {results.map((result) => (
              <li key={result.id} className="rounded-2xl border border-gray-100 bg-white p-4 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-gray-900">{result.label}</div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{result.hint}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyValue(result.value, result.label)}
                    disabled={!result.value}
                    className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-700 hover:bg-emerald-50 disabled:opacity-40 ${FOCUS}`}
                  >
                    Copy
                  </button>
                </div>
                <p className="mt-3 break-all font-mono text-sm leading-6 text-emerald-950">
                  {result.value || '—'}
                </p>
              </li>
            ))}
          </ul>
          <p role="status" className="min-h-5 text-xs font-medium text-emerald-700">{status}</p>
        </div>
      </div>
    </section>
  );
}
