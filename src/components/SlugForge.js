import React, { useEffect, useId, useMemo, useState } from 'react';

const STORAGE_KEY = 'slug-forge-v1';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2';

const SCOPES = [
  { id: 'line', label: 'Each line' },
  { id: 'whole', label: 'Whole text' },
];

const SEPARATORS = [
  { id: '-', label: 'Hyphen' },
  { id: '_', label: 'Underscore' },
  { id: '.', label: 'Dot' },
];

const LIMITS = [
  { id: 0, label: 'None' },
  { id: 40, label: '40' },
  { id: 60, label: '60' },
  { id: 80, label: '80' },
];

const FILLER = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'to', 'for', 'in', 'on', 'at', 'by', 'with', 'from']);

const SAMPLE = [
  'Café au Lait & the Morning Roll',
  'HTTP Response Codes — a Field Guide',
  'Naïve résumé for São Paulo',
].join('\n');

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return {
      text: typeof data.text === 'string' ? data.text : '',
      scope: data.scope === 'whole' ? 'whole' : 'line',
      separator: SEPARATORS.some((item) => item.id === data.separator) ? data.separator : '-',
      limit: LIMITS.some((item) => item.id === data.limit) ? data.limit : 0,
      lowercase: data.lowercase !== false,
      dropFiller: Boolean(data.dropFiller),
      fold: data.fold !== false,
    };
  } catch {
    return null;
  }
}

function foldAccents(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function tokenize(line, fold) {
  const source = fold ? foldAccents(line) : line;
  const cleaned = source.replace(/&/g, ' and ').replace(/['’]/g, '');
  const matches = fold
    ? cleaned.match(/[A-Za-z0-9]+/g)
    : cleaned.match(/[0-9A-Za-z\u00C0-\u024F]+/g);
  return matches || [];
}

function limitSlug(slug, max, separator) {
  if (!max || slug.length <= max) return { slug, trimmed: false };
  const head = slug.slice(0, max);
  if (slug[max] === separator) return { slug: head, trimmed: true };
  const last = head.lastIndexOf(separator);
  return { slug: last > 0 ? head.slice(0, last) : head, trimmed: true };
}

function slugifyLine(line, options) {
  let words = tokenize(line, options.fold);
  if (!words.length) return { slug: '', words: 0, trimmed: false };

  if (options.dropFiller) {
    const kept = words.filter((word) => !FILLER.has(word.toLowerCase()));
    if (kept.length) words = kept;
  }

  const parts = words.map((word) => (options.lowercase ? word.toLowerCase() : word));
  const joined = parts.join(options.separator);
  const limited = limitSlug(joined, options.limit, options.separator);
  return { slug: limited.slug, words: parts.length, trimmed: limited.trimmed };
}

function shapeSlugs(text, options) {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const chunks = options.scope === 'whole'
    ? [normalized.replace(/\n+/g, ' ').trim()].filter(Boolean)
    : normalized.split('\n');

  let words = 0;
  let trimmed = 0;
  let longest = 0;
  const slugs = [];

  chunks.forEach((chunk) => {
    if (!chunk.trim()) return;
    const shaped = slugifyLine(chunk, options);
    if (!shaped.slug) return;
    slugs.push(shaped.slug);
    words += shaped.words;
    if (shaped.trimmed) trimmed += 1;
    if (shaped.slug.length > longest) longest = shaped.slug.length;
  });

  return {
    output: slugs.join('\n'),
    titles: slugs.length,
    words,
    longest,
    trimmed,
  };
}

function ChoiceRow({ label, options, value, onChange }) {
  return (
    <div>
      <div className="text-[10px] font-bold uppercase tracking-widest text-teal-800/80">{label}</div>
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
                  ? 'border-teal-300 bg-teal-50 text-teal-800 shadow-sm shadow-teal-600/10'
                  : 'border-gray-200 bg-white text-gray-500 hover:border-teal-200'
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

export default function SlugForge() {
  const labelId = useId();
  const saved = useMemo(() => loadSaved(), []);
  const [text, setText] = useState(() => saved?.text ?? '');
  const [scope, setScope] = useState(() => saved?.scope ?? 'line');
  const [separator, setSeparator] = useState(() => saved?.separator ?? '-');
  const [limit, setLimit] = useState(() => saved?.limit ?? 0);
  const [lowercase, setLowercase] = useState(() => saved?.lowercase ?? true);
  const [dropFiller, setDropFiller] = useState(() => saved?.dropFiller ?? false);
  const [fold, setFold] = useState(() => saved?.fold ?? true);
  const [status, setStatus] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ text, scope, separator, limit, lowercase, dropFiller, fold }),
      );
    } catch {
      // Ignore storage failures so the builder still works for this visit.
    }
  }, [text, scope, separator, limit, lowercase, dropFiller, fold]);

  const shaped = useMemo(
    () => shapeSlugs(text, { scope, separator, limit, lowercase, dropFiller, fold }),
    [text, scope, separator, limit, lowercase, dropFiller, fold],
  );

  const statCards = [
    { label: 'Slugs', value: shaped.titles ? String(shaped.titles) : '—' },
    { label: 'Words kept', value: shaped.titles ? String(shaped.words) : '—' },
    { label: 'Longest', value: shaped.titles ? String(shaped.longest) : '—' },
    { label: 'Trimmed', value: shaped.titles ? String(shaped.trimmed) : '—' },
  ];

  const copyOutput = async () => {
    if (!shaped.output) {
      setStatus('Nothing to copy yet.');
      return;
    }
    try {
      await navigator.clipboard.writeText(shaped.output);
      setStatus('Slugs copied.');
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
    <section aria-labelledby={labelId} className="max-w-7xl mx-auto my-12 p-6 md:p-8 bg-white rounded-3xl shadow-[0_20px_50px_rgba(13,148,136,0.08)] border border-gray-100 overflow-hidden relative">
      <div aria-hidden="true" className="absolute top-0 right-0 w-96 h-96 bg-teal-50 rounded-full blur-3xl opacity-80 -mr-32 -mt-32 pointer-events-none" />
      <div aria-hidden="true" className="absolute bottom-0 left-0 w-80 h-80 bg-cyan-50 rounded-full blur-3xl opacity-70 -ml-24 -mb-24 pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-gray-100 gap-4">
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-tr from-teal-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-teal-600/20">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
          </div>
          <div>
            <h2 id={labelId} className="text-3xl font-extrabold text-gray-900 tracking-tight">Slug Forge</h2>
            <p className="text-gray-500 text-sm font-medium mt-0.5">Turn titles into URL slugs, one line at a time or as a single phrase</p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start shrink-0">
          <button type="button" onClick={loadSample} className={`rounded-xl border border-teal-200 bg-white px-4 py-2 text-sm font-bold text-teal-700 active:scale-95 transition-all ${FOCUS}`}>
            Sample
          </button>
          <button type="button" onClick={clearText} className={`rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-500 active:scale-95 transition-all ${FOCUS}`}>
            Clear
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-teal-100 bg-teal-50/70 px-4 py-3 min-w-0">
            <div className="text-lg sm:text-2xl font-black tabular-nums truncate text-teal-950">{card.value}</div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-teal-800/80">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        <div className="lg:col-span-5 min-w-0">
          <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4 md:p-5">
            <label htmlFor={`${labelId}-text`} className="text-sm font-semibold text-gray-600">Titles</label>
            <textarea
              id={`${labelId}-text`}
              value={text}
              onChange={(event) => { setText(event.target.value); setStatus(''); }}
              placeholder="Paste a title, or one title per line…"
              spellCheck={false}
              rows={12}
              className={`mt-3 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-mono text-gray-800 leading-relaxed resize-y outline-none ${FOCUS}`}
            />
          </div>
        </div>

        <div className="lg:col-span-7 min-w-0 space-y-4">
          <div className="rounded-2xl border border-gray-100 bg-white p-4 md:p-5 space-y-4">
            <ChoiceRow label="Scope" options={SCOPES} value={scope} onChange={(next) => { setScope(next); setStatus(''); }} />
            <ChoiceRow label="Separator" options={SEPARATORS} value={separator} onChange={(next) => { setSeparator(next); setStatus(''); }} />
            <ChoiceRow label="Max length" options={LIMITS} value={limit} onChange={(next) => { setLimit(next); setStatus(''); }} />
            <div className="space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lowercase}
                  onChange={(event) => { setLowercase(event.target.checked); setStatus(''); }}
                  className={`mt-0.5 h-4 w-4 accent-teal-600 ${FOCUS}`}
                />
                <span>
                  <span className="block text-sm font-semibold text-gray-700">Lowercase</span>
                  <span className="block text-xs font-medium text-gray-400">Writes every word in lowercase before joining.</span>
                </span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dropFiller}
                  onChange={(event) => { setDropFiller(event.target.checked); setStatus(''); }}
                  className={`mt-0.5 h-4 w-4 accent-teal-600 ${FOCUS}`}
                />
                <span>
                  <span className="block text-sm font-semibold text-gray-700">Drop small words</span>
                  <span className="block text-xs font-medium text-gray-400">Skips a, the, and, for, and similar words when something else remains.</span>
                </span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fold}
                  onChange={(event) => { setFold(event.target.checked); setStatus(''); }}
                  className={`mt-0.5 h-4 w-4 accent-teal-600 ${FOCUS}`}
                />
                <span>
                  <span className="block text-sm font-semibold text-gray-700">Fold accents</span>
                  <span className="block text-xs font-medium text-gray-400">Turns café into cafe and keeps the slug in plain letters and digits.</span>
                </span>
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-teal-100 bg-teal-50 px-4 py-4 md:px-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-teal-800/80">Slugs</h3>
              <button
                type="button"
                onClick={copyOutput}
                className={`rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-teal-700 border border-teal-200 active:scale-95 transition-all ${FOCUS}`}
              >
                Copy
              </button>
            </div>
            <pre className="mt-3 whitespace-pre-wrap break-all font-mono text-sm font-semibold leading-relaxed text-teal-950 min-h-16">
              {shaped.output || 'Slugs will land here.'}
            </pre>
            <p className="mt-2 text-xs font-medium text-teal-900/70">
              Ampersands become “and”. A length limit cuts on a separator so a word is not left half-finished.
            </p>
          </div>
        </div>
      </div>

      <p role="status" className="relative z-10 mt-4 min-h-5 text-sm font-medium text-teal-800">{status}</p>
    </section>
  );
}
