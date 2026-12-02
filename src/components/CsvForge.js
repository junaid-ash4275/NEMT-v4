import React, { useEffect, useId, useMemo, useState } from 'react';

const STORAGE_KEY = 'csv-forge-v1';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2';
const PREVIEW_LIMIT = 6;
const MAX_CHARS = 500000;

const DELIMITERS = [
  { id: 'auto', label: 'Auto' },
  { id: ',', label: 'Comma' },
  { id: '\t', label: 'Tab' },
  { id: ';', label: 'Semicolon' },
  { id: '|', label: 'Pipe' },
];

const DELIMITER_LABEL = {
  ',': 'Comma',
  '\t': 'Tab',
  ';': 'Semicolon',
  '|': 'Pipe',
};

const SAMPLE_CSV = `name,role,city,active
"Ada Lovelace",Mathematician,"London, UK",true
"Grace Hopper","Rear admiral",Arlington,true
Alan Turing,Logician,Manchester,false`;

const SAMPLE_JSON = `[
  {
    "name": "Ada Lovelace",
    "role": "Mathematician",
    "city": "London, UK",
    "active": true
  },
  {
    "name": "Grace Hopper",
    "role": "Rear admiral",
    "city": "Arlington",
    "active": true
  }
]`;

const EMPTY = {
  error: '',
  warning: '',
  output: '',
  headers: [],
  preview: [],
  rows: 0,
  columns: 0,
  delimiterLabel: '—',
  hiddenRows: 0,
};

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const delimiter = DELIMITERS.some((item) => item.id === data.delimiter) ? data.delimiter : 'auto';
    return {
      text: typeof data.text === 'string' ? data.text : '',
      mode: data.mode === 'to-csv' ? 'to-csv' : 'to-json',
      delimiter,
      hasHeader: data.hasHeader !== false,
      trim: data.trim !== false,
      infer: data.infer !== false,
    };
  } catch {
    return null;
  }
}

function detectDelimiter(text) {
  const counts = { ',': 0, '\t': 0, ';': 0, '|': 0 };
  let inQuotes = false;
  let lines = 0;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') {
        i += 1;
        continue;
      }
      inQuotes = !inQuotes;
      continue;
    }
    if (!inQuotes && (char === '\n' || char === '\r')) {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      lines += 1;
      if (lines >= 8) break;
      continue;
    }
    if (!inQuotes && Object.prototype.hasOwnProperty.call(counts, char)) {
      counts[char] += 1;
    }
  }

  let best = ',';
  let bestCount = 0;
  Object.entries(counts).forEach(([delimiter, count]) => {
    if (count > bestCount) {
      best = delimiter;
      bestCount = count;
    }
  });
  return best;
}

function parseCsv(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  const pushRow = () => {
    row.push(cell);
    rows.push(row);
    row = [];
    cell = '';
  };

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"' && cell === '') {
      inQuotes = true;
      continue;
    }
    if (char === delimiter) {
      row.push(cell);
      cell = '';
      continue;
    }
    if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      pushRow();
      continue;
    }
    cell += char;
  }

  if (cell.length || row.length) pushRow();
  while (rows.length && rows[rows.length - 1].every((value) => value === '')) rows.pop();

  return { rows, unclosed: inQuotes };
}

function uniqueHeaders(headers) {
  const seen = new Map();
  return headers.map((header) => {
    const count = seen.get(header) || 0;
    seen.set(header, count + 1);
    return count === 0 ? header : `${header}_${count + 1}`;
  });
}

function inferValue(raw, trim) {
  const value = trim ? raw.trim() : raw;
  if (value === '') return null;
  if (/^(true|false)$/i.test(value)) return value.toLowerCase() === 'true';
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value)) {
    const number = Number(value);
    if (Number.isFinite(number) && Math.abs(number) <= Number.MAX_SAFE_INTEGER) return number;
  }
  return value;
}

function cellText(raw, trim) {
  return trim ? raw.trim() : raw;
}

function csvToJson(text, { delimiter, hasHeader, trim, infer }) {
  const { rows, unclosed } = parseCsv(text, delimiter);
  if (!rows.length) return { ...EMPTY, delimiterLabel: DELIMITER_LABEL[delimiter] };

  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const sourceRows = hasHeader ? rows.slice(1) : rows;
  let headers;

  if (hasHeader) {
    const headerRow = rows[0].map((cell, index) => cellText(cell, trim) || `column_${index + 1}`);
    while (headerRow.length < width) headerRow.push(`column_${headerRow.length + 1}`);
    headers = uniqueHeaders(headerRow);
  } else {
    headers = Array.from({ length: width }, (_, index) => `column_${index + 1}`);
  }

  const records = sourceRows.map((row) => {
    if (hasHeader) {
      const record = {};
      headers.forEach((key, index) => {
        const raw = row[index] ?? '';
        record[key] = infer ? inferValue(raw, trim) : cellText(raw, trim);
      });
      return record;
    }
    return headers.map((_, index) => {
      const raw = row[index] ?? '';
      return infer ? inferValue(raw, trim) : cellText(raw, trim);
    });
  });

  return {
    error: '',
    warning: unclosed ? 'A quote was left open. The rest of the text stayed inside that cell.' : '',
    output: JSON.stringify(records, null, 2),
    headers,
    preview: sourceRows.slice(0, PREVIEW_LIMIT).map((row) => headers.map((_, index) => cellText(row[index] ?? '', trim))),
    rows: sourceRows.length,
    columns: headers.length,
    delimiterLabel: DELIMITER_LABEL[delimiter],
    hiddenRows: Math.max(0, sourceRows.length - PREVIEW_LIMIT),
  };
}

function escapeCell(value, delimiter) {
  const text = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/["\n\r]/.test(text) || text.includes(delimiter)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function jsonToCsv(text, delimiter) {
  let value;
  try {
    value = JSON.parse(text);
  } catch (error) {
    return { ...EMPTY, error: error.message || 'That text is not valid JSON.', delimiterLabel: DELIMITER_LABEL[delimiter] };
  }

  if (!Array.isArray(value)) {
    return { ...EMPTY, error: 'Paste a JSON array of objects, or an array of arrays.', delimiterLabel: DELIMITER_LABEL[delimiter] };
  }
  if (!value.length) {
    return { ...EMPTY, delimiterLabel: DELIMITER_LABEL[delimiter] };
  }

  const objects = value.every((row) => row && typeof row === 'object' && !Array.isArray(row));
  const arrays = value.every((row) => Array.isArray(row));
  if (!objects && !arrays) {
    return {
      ...EMPTY,
      error: 'Every item needs to be a row object, or every item needs to be an array of cells.',
      delimiterLabel: DELIMITER_LABEL[delimiter],
    };
  }

  if (arrays) {
    const width = value.reduce((max, row) => Math.max(max, row.length), 0);
    const headers = Array.from({ length: width }, (_, index) => `column_${index + 1}`);
    const output = value.map((row) => headers.map((_, index) => escapeCell(row[index], delimiter)).join(delimiter)).join('\n');
    return {
      error: '',
      warning: '',
      output,
      headers,
      preview: value.slice(0, PREVIEW_LIMIT).map((row) => headers.map((_, index) => (row[index] == null ? '' : typeof row[index] === 'object' ? JSON.stringify(row[index]) : String(row[index])))),
      rows: value.length,
      columns: width,
      delimiterLabel: DELIMITER_LABEL[delimiter],
      hiddenRows: Math.max(0, value.length - PREVIEW_LIMIT),
    };
  }

  const headers = [];
  const seen = new Set();
  value.forEach((row) => {
    Object.keys(row).forEach((key) => {
      if (!seen.has(key)) {
        seen.add(key);
        headers.push(key);
      }
    });
  });

  const lines = [
    headers.map((key) => escapeCell(key, delimiter)).join(delimiter),
    ...value.map((row) => headers.map((key) => escapeCell(row[key], delimiter)).join(delimiter)),
  ];

  return {
    error: '',
    warning: '',
    output: lines.join('\n'),
    headers,
    preview: value.slice(0, PREVIEW_LIMIT).map((row) => headers.map((key) => (row[key] == null ? '' : typeof row[key] === 'object' ? JSON.stringify(row[key]) : String(row[key])))),
    rows: value.length,
    columns: headers.length,
    delimiterLabel: DELIMITER_LABEL[delimiter],
    hiddenRows: Math.max(0, value.length - PREVIEW_LIMIT),
  };
}

function convert(text, options) {
  const source = text.replace(/^\uFEFF/, '');
  if (!source.trim()) return EMPTY;
  if (source.length > MAX_CHARS) {
    return { ...EMPTY, error: 'That sheet is over 500,000 characters. Trim it and try again.' };
  }

  if (options.mode === 'to-csv') {
    const delimiter = options.delimiter === 'auto' ? ',' : options.delimiter;
    return jsonToCsv(source, delimiter);
  }

  const delimiter = options.delimiter === 'auto' ? detectDelimiter(source) : options.delimiter;
  return csvToJson(source, { ...options, delimiter });
}

export default function CsvForge() {
  const labelId = useId();
  const saved = useMemo(() => loadSaved(), []);
  const [text, setText] = useState(() => saved?.text ?? '');
  const [mode, setMode] = useState(() => saved?.mode ?? 'to-json');
  const [delimiter, setDelimiter] = useState(() => saved?.delimiter ?? 'auto');
  const [hasHeader, setHasHeader] = useState(() => saved?.hasHeader ?? true);
  const [trim, setTrim] = useState(() => saved?.trim ?? true);
  const [infer, setInfer] = useState(() => saved?.infer ?? true);
  const [status, setStatus] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ text, mode, delimiter, hasHeader, trim, infer }));
    } catch {
      // Ignore storage failures so the converter still works for this visit.
    }
  }, [text, mode, delimiter, hasHeader, trim, infer]);

  const result = useMemo(
    () => convert(text, { mode, delimiter, hasHeader, trim, infer }),
    [text, mode, delimiter, hasHeader, trim, infer],
  );

  const outputKind = mode === 'to-json' ? 'JSON' : 'CSV';
  const statCards = [
    { label: 'Rows', value: result.error ? '—' : result.rows.toLocaleString() },
    { label: 'Columns', value: result.error ? '—' : result.columns.toLocaleString() },
    { label: 'Delimiter', value: result.delimiterLabel },
    { label: 'Output', value: result.error || !text.trim() ? '—' : outputKind },
  ];

  const copyOutput = async () => {
    if (!result.output) {
      setStatus(result.error ? 'Fix the input before copying.' : 'Nothing to copy yet.');
      return;
    }
    try {
      await navigator.clipboard.writeText(result.output);
      setStatus(`${outputKind} copied.`);
    } catch {
      setStatus('Clipboard is blocked in this browser. Select the output and copy it manually.');
    }
  };

  const downloadOutput = () => {
    if (!result.output) {
      setStatus(result.error ? 'Fix the input before downloading.' : 'Nothing to download yet.');
      return;
    }
    const blob = new Blob([result.output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = mode === 'to-json' ? 'rows.json' : 'rows.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus(`${outputKind} downloaded.`);
  };

  const loadSample = () => {
    setText(mode === 'to-json' ? SAMPLE_CSV : SAMPLE_JSON);
    setStatus('Sample loaded.');
  };

  return (
    <section aria-labelledby={labelId} className="max-w-7xl mx-auto my-12 p-6 md:p-8 bg-white rounded-3xl shadow-[0_20px_50px_rgba(225,29,72,0.08)] border border-gray-100 overflow-hidden relative">
      <div aria-hidden="true" className="absolute top-0 right-0 w-96 h-96 bg-rose-50 rounded-full blur-3xl opacity-80 -mr-32 -mt-32 pointer-events-none" />
      <div aria-hidden="true" className="absolute bottom-0 left-0 w-80 h-80 bg-pink-50 rounded-full blur-3xl opacity-70 -ml-24 -mb-24 pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-gray-100 gap-4">
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-tr from-rose-600 to-pink-500 flex items-center justify-center text-white shadow-md shadow-rose-600/20">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <line x1="3" y1="9" x2="21" y2="9" />
              <line x1="3" y1="15" x2="21" y2="15" />
              <line x1="9" y1="9" x2="9" y2="21" />
            </svg>
          </div>
          <div>
            <h2 id={labelId} className="text-3xl font-extrabold text-gray-900 tracking-tight">CSV Forge</h2>
            <p className="text-gray-500 text-sm font-medium mt-0.5">Turn a spreadsheet into JSON, or JSON rows back into CSV</p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start shrink-0">
          <button type="button" onClick={loadSample} className={`rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-bold text-rose-700 active:scale-95 transition-all ${FOCUS}`}>
            Sample
          </button>
          <button type="button" onClick={() => { setText(''); setStatus(''); }} className={`rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-500 active:scale-95 transition-all ${FOCUS}`}>
            Clear
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-rose-100 bg-rose-50/70 px-4 py-3 min-w-0">
            <div className="text-lg sm:text-2xl font-black tabular-nums text-rose-950 truncate">{card.value}</div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-rose-800/80">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        <div className="lg:col-span-5 min-w-0 space-y-4">
          <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4 md:p-5">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={`${labelId}-input`} className="text-sm font-semibold text-gray-600">
                {mode === 'to-json' ? 'Spreadsheet' : 'JSON rows'}
              </label>
              <div className="flex rounded-xl border border-gray-200 bg-white p-1">
                {[
                  { id: 'to-json', label: 'To JSON' },
                  { id: 'to-csv', label: 'To CSV' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={mode === item.id}
                    onClick={() => { setMode(item.id); setStatus(''); }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold active:scale-95 transition-all ${FOCUS} ${mode === item.id ? 'bg-rose-600 text-white' : 'text-gray-500'}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              id={`${labelId}-input`}
              value={text}
              onChange={(event) => { setText(event.target.value); setStatus(''); }}
              placeholder={mode === 'to-json' ? 'Paste CSV, TSV, or semicolon-separated rows…' : 'Paste a JSON array of objects…'}
              spellCheck={false}
              rows={12}
              className={`mt-3 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs font-mono leading-6 text-gray-800 resize-y outline-none ${FOCUS}`}
            />
            {result.error ? (
              <p className="mt-2 text-xs font-medium text-rose-600">{result.error}</p>
            ) : (
              <p className="mt-2 text-xs font-medium text-gray-400">
                {mode === 'to-json'
                  ? 'Quoted commas stay in one cell. Conversion stays in the browser.'
                  : 'Objects become a header row. Arrays of arrays stay headerless.'}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-4 md:p-5 space-y-4">
            <div>
              <div className="text-sm font-semibold text-gray-600">Delimiter</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {DELIMITERS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={delimiter === item.id}
                    onClick={() => setDelimiter(item.id)}
                    className={`rounded-xl px-3 py-2 text-xs font-bold active:scale-95 transition-all ${FOCUS} ${delimiter === item.id ? 'bg-rose-600 text-white' : 'border border-gray-200 bg-white text-gray-600'}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            {mode === 'to-json' ? (
              <div className="flex flex-wrap gap-2">
                <button type="button" aria-pressed={hasHeader} onClick={() => setHasHeader((value) => !value)} className={`rounded-xl px-3 py-2 text-xs font-bold active:scale-95 transition-all ${FOCUS} ${hasHeader ? 'bg-rose-600 text-white' : 'border border-gray-200 bg-white text-gray-600'}`}>
                  Header row
                </button>
                <button type="button" aria-pressed={trim} onClick={() => setTrim((value) => !value)} className={`rounded-xl px-3 py-2 text-xs font-bold active:scale-95 transition-all ${FOCUS} ${trim ? 'bg-rose-600 text-white' : 'border border-gray-200 bg-white text-gray-600'}`}>
                  Trim cells
                </button>
                <button type="button" aria-pressed={infer} onClick={() => setInfer((value) => !value)} className={`rounded-xl px-3 py-2 text-xs font-bold active:scale-95 transition-all ${FOCUS} ${infer ? 'bg-rose-600 text-white' : 'border border-gray-200 bg-white text-gray-600'}`}>
                  Typed values
                </button>
              </div>
            ) : (
              <p className="text-xs font-medium text-gray-400">Auto writes commas. Pick another delimiter when the destination expects one.</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 min-w-0 space-y-4">
          <div className="rounded-2xl border border-gray-100 bg-white p-4 md:p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Preview</h3>
              {result.hiddenRows > 0 ? (
                <span className="text-[10px] font-bold uppercase tracking-widest text-rose-400">
                  {result.hiddenRows.toLocaleString()} more rows in the output
                </span>
              ) : null}
            </div>
            {result.headers.length ? (
              <div className="mt-3 overflow-auto max-h-64 rounded-xl border border-rose-100">
                <table className="w-full text-left text-xs">
                  <thead className="bg-rose-50 text-rose-900">
                    <tr>
                      {result.headers.map((header) => (
                        <th key={header} title={header} className="px-3 py-2 font-bold max-w-[12rem] truncate whitespace-nowrap">{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.preview.length ? result.preview.map((row, rowIndex) => (
                      <tr key={rowIndex} className="border-t border-rose-50">
                        {row.map((cell, cellIndex) => (
                          <td key={cellIndex} className="px-3 py-2 font-mono text-gray-700 max-w-[12rem] truncate whitespace-nowrap" title={cell}>
                            {cell === '' ? <span className="text-gray-300">—</span> : cell}
                          </td>
                        ))}
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={result.headers.length} className="px-3 py-6 text-center text-xs font-medium text-gray-400">No data rows yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-dashed border-rose-100 px-4 py-10 text-center text-xs font-medium text-gray-400">
                Paste a sheet to see the columns before you copy them.
              </div>
            )}
            {result.warning ? <p className="mt-3 text-xs font-medium text-amber-700">{result.warning}</p> : null}
          </div>

          <div className="rounded-2xl bg-slate-900 p-4 md:p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-rose-300">{outputKind}</h3>
              <div className="flex items-center gap-2">
                <button type="button" onClick={downloadOutput} disabled={!result.output} className={`rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-rose-300 hover:text-white disabled:opacity-40 ${FOCUS}`}>
                  Download
                </button>
                <button type="button" onClick={copyOutput} disabled={!result.output} className={`rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-rose-300 hover:text-white disabled:opacity-40 ${FOCUS}`}>
                  Copy
                </button>
              </div>
            </div>
            <pre className="mt-3 max-h-80 overflow-auto text-xs leading-6 font-mono text-rose-100 whitespace-pre-wrap">
              {result.output || (result.error ? '// fix the input to convert' : '// paste a sheet to convert')}
            </pre>
          </div>

          <p role="status" className="min-h-5 text-xs font-medium text-rose-700">{status}</p>
        </div>
      </div>
    </section>
  );
}
