import React, { useEffect, useId, useMemo, useState } from 'react';

const STORAGE_KEY = 'wrap-forge-v1';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2';

const MODES = [
  { id: 'wrap', label: 'Wrap' },
  { id: 'unwrap', label: 'Unwrap' },
];

const WIDTHS = [
  { id: 40, label: '40' },
  { id: 60, label: '60' },
  { id: 72, label: '72' },
  { id: 80, label: '80' },
];

const SAMPLE = [
  'The quick brown fox jumps over the lazy dog beside the old stone bridge, then pauses to watch the river catch the last of the light.',
  '',
  'Hard wraps belong',
  'on their own lines',
  'until you unwrap them',
  'back into one paragraph.',
].join('\n');

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return {
      text: typeof data.text === 'string' ? data.text : '',
      mode: data.mode === 'unwrap' ? 'unwrap' : 'wrap',
      width: WIDTHS.some((item) => item.id === data.width) ? data.width : 72,
      breakLong: Boolean(data.breakLong),
    };
  } catch {
    return null;
  }
}

function paragraphsOf(text) {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!normalized.trim()) return [];
  return normalized
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
}

function wrapWords(words, width, breakLong) {
  const lines = [];
  let current = '';

  const place = (word) => {
    if (!word) return;
    const fitsWhole = word.length <= width || !breakLong;
    if (fitsWhole) {
      if (!current) current = word;
      else if (current.length + 1 + word.length <= width) current = `${current} ${word}`;
      else {
        lines.push(current);
        current = word;
      }
      return;
    }

    let rest = word;
    if (current) {
      lines.push(current);
      current = '';
    }
    while (rest.length > width) {
      lines.push(rest.slice(0, width));
      rest = rest.slice(width);
    }
    current = rest;
  };

  words.forEach(place);
  if (current) lines.push(current);
  return lines;
}

function shapeText(text, options) {
  const blocks = paragraphsOf(text);
  if (!blocks.length) {
    return { output: '', paragraphs: 0, lines: 0, longest: 0, over: 0 };
  }

  const shaped = blocks.map((block) => {
    const words = block.split(/\s+/).filter(Boolean);
    if (options.mode === 'unwrap') return words.join(' ');
    return wrapWords(words, options.width, options.breakLong).join('\n');
  });

  const output = shaped.join('\n\n');
  const contentLines = output.split('\n').filter((line) => line.length > 0);
  let longest = 0;
  let over = 0;
  contentLines.forEach((line) => {
    if (line.length > longest) longest = line.length;
    if (line.length > options.width) over += 1;
  });

  return {
    output,
    paragraphs: blocks.length,
    lines: contentLines.length,
    longest,
    over,
  };
}

function ChoiceRow({ label, options, value, onChange }) {
  return (
    <div>
      <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-800/80">{label}</div>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 ${FOCUS} ${
                selected
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 shadow-sm shadow-emerald-600/10'
                  : 'border-gray-200 bg-white text-gray-500 hover:border-emerald-200'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function WrapForge() {
  const labelId = useId();
  const saved = useMemo(() => loadSaved(), []);
  const [text, setText] = useState(() => saved?.text ?? '');
  const [mode, setMode] = useState(() => saved?.mode ?? 'wrap');
  const [width, setWidth] = useState(() => saved?.width ?? 72);
  const [breakLong, setBreakLong] = useState(() => saved?.breakLong ?? false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ text, mode, width, breakLong }));
    } catch {
      // Ignore storage failures so the formatter still works for this visit.
    }
  }, [text, mode, width, breakLong]);

  const shaped = useMemo(
    () => shapeText(text, { mode, width, breakLong }),
    [text, mode, width, breakLong],
  );

  const statCards = [
    { label: 'Paragraphs', value: shaped.paragraphs ? String(shaped.paragraphs) : '—' },
    { label: 'Lines', value: shaped.paragraphs ? String(shaped.lines) : '—' },
    { label: 'Longest', value: shaped.paragraphs ? String(shaped.longest) : '—' },
    { label: 'Over width', value: shaped.paragraphs ? String(shaped.over) : '—' },
  ];

  const copyOutput = async () => {
    if (!shaped.output) {
      setStatus('Nothing to copy yet.');
      return;
    }
    try {
      await navigator.clipboard.writeText(shaped.output);
      setStatus(mode === 'unwrap' ? 'Unwrapped text copied.' : 'Wrapped text copied.');
    } catch {
      setStatus('Clipboard is blocked in this browser.');
    }
  };

  const loadSample = () => {
    setText(SAMPLE);
    setStatus('');
  };

  const clearText = () => {
    setText('');
    setStatus('');
  };

  return (
    <section aria-labelledby={labelId} className="max-w-7xl mx-auto my-12 p-6 md:p-8 bg-white rounded-3xl shadow-[0_20px_50px_rgba(5,150,105,0.08)] border border-gray-100 overflow-hidden relative">
      <div aria-hidden="true" className="absolute top-0 right-0 w-96 h-96 bg-emerald-50 rounded-full blur-3xl opacity-80 -mr-32 -mt-32 pointer-events-none" />
      <div aria-hidden="true" className="absolute bottom-0 left-0 w-80 h-80 bg-lime-50 rounded-full blur-3xl opacity-70 -ml-24 -mb-24 pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-gray-100 gap-4">
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-tr from-emerald-600 to-lime-500 flex items-center justify-center text-white shadow-md shadow-emerald-600/20">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18" />
              <path d="M3 12h15a3 3 0 1 1 0 6h-4" />
              <path d="m16 16-2 2 2 2" />
              <path d="M3 18h7" />
            </svg>
          </div>
          <div>
            <h2 id={labelId} className="text-3xl font-extrabold text-gray-900 tracking-tight">Wrap Forge</h2>
            <p className="text-gray-500 text-sm font-medium mt-0.5">Reflow paragraphs to a column width, or join hard-wrapped lines back together</p>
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
        {statCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 min-w-0">
            <div className="text-lg sm:text-2xl font-black tabular-nums truncate text-emerald-950">{card.value}</div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-800/80">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        <div className="lg:col-span-5 min-w-0">
          <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4 md:p-5">
            <label htmlFor={`${labelId}-text`} className="text-sm font-semibold text-gray-600">Text</label>
            <textarea
              id={`${labelId}-text`}
              value={text}
              onChange={(event) => { setText(event.target.value); setStatus(''); }}
              placeholder="Paste a paragraph, or hard-wrapped lines…"
              spellCheck={false}
              rows={12}
              className={`mt-3 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-mono text-gray-800 leading-relaxed resize-y outline-none ${FOCUS}`}
            />
          </div>
        </div>

        <div className="lg:col-span-7 min-w-0 space-y-4">
          <div className="rounded-2xl border border-gray-100 bg-white p-4 md:p-5 space-y-4">
            <ChoiceRow label="Mode" options={MODES} value={mode} onChange={(next) => { setMode(next); setStatus(''); }} />
            <ChoiceRow label="Column width" options={WIDTHS} value={width} onChange={(next) => { setWidth(next); setStatus(''); }} />
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={breakLong}
                onChange={(event) => { setBreakLong(event.target.checked); setStatus(''); }}
                className={`mt-0.5 h-4 w-4 accent-emerald-600 ${FOCUS}`}
              />
              <span>
                <span className="block text-sm font-semibold text-gray-700">Break long words</span>
                <span className="block text-xs font-medium text-gray-400">Splits a word that runs past the column instead of leaving that line over width.</span>
              </span>
            </label>
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-4 md:px-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-emerald-800/80">
                {mode === 'unwrap' ? 'Unwrapped' : 'Wrapped'}
              </h3>
              <button
                type="button"
                onClick={copyOutput}
                className={`rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 border border-emerald-200 active:scale-95 transition-all ${FOCUS}`}
              >
                Copy
              </button>
            </div>
            <pre className="mt-3 whitespace-pre-wrap break-all font-mono text-sm font-semibold leading-relaxed text-emerald-950 min-h-16">
              {shaped.output || 'Reflowed text will land here.'}
            </pre>
            <p className="mt-2 text-xs font-medium text-emerald-900/70">
              A blank line keeps a paragraph break. A single line break inside a paragraph is treated as a space. Column width applies when measuring lines, and when wrapping.
            </p>
          </div>
        </div>
      </div>

      <p role="status" className="relative z-10 mt-4 min-h-5 text-sm font-medium text-emerald-800">{status}</p>
    </section>
  );
}
