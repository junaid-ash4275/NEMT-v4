import React, { useEffect, useId, useMemo, useState } from 'react';

const STORAGE_KEY = 'type-draft-v1';
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2';
const MAX_DEPTH = 8;

const SAMPLE = `{
  "id": "usr_4821",
  "name": "Ada Lovelace",
  "active": true,
  "visits": 12,
  "nickname": null,
  "address": {
    "city": "London",
    "postalCode": "W1A 1AA"
  },
  "tags": ["math", "engines"],
  "orders": [
    { "id": "ord_1", "total": 18.5, "shipped": true },
    { "id": "ord_2", "total": 4, "note": "gift" }
  ]
}`;

const DECLARATIONS = [
  { id: 'interface', label: 'Interface' },
  { id: 'type', label: 'Type' },
];

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return {
      text: typeof data.text === 'string' ? data.text : '',
      rootName: typeof data.rootName === 'string' ? data.rootName : 'Root',
      declaration: data.declaration === 'type' ? 'type' : 'interface',
      exported: data.exported !== false,
      readonly: data.readonly === true,
    };
  } catch {
    return null;
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function tokenize(value) {
  return String(value)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
}

function singularize(word) {
  if (word.length <= 3) return word;
  if (/ies$/i.test(word)) return `${word.slice(0, -3)}y`;
  if (/(ses|xes|zes|ches|shes)$/i.test(word)) return word.slice(0, -2);
  if (/(us|is|ss)$/i.test(word)) return word;
  if (/s$/i.test(word)) return word.slice(0, -1);
  return word;
}

function toPascal(value) {
  const words = tokenize(value);
  if (!words.length) return 'Value';
  const name = words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join('');
  return /^[A-Za-z_$]/.test(name) ? name : `T${name}`;
}

function singularPascal(value) {
  const words = tokenize(value);
  if (!words.length) return 'Item';
  words[words.length - 1] = singularize(words[words.length - 1]);
  return toPascal(words.join(' '));
}

function formatKey(key) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : `'${key.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

function scalarType(value) {
  if (value === null) return 'null';
  if (typeof value === 'string') return 'string';
  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'number') return 'number';
  return 'unknown';
}

function joinUnion(types) {
  const unique = [];
  types.forEach((type) => {
    if (type && !unique.includes(type)) unique.push(type);
  });
  const rank = { null: 0, boolean: 1, number: 2, string: 3, unknown: 4 };
  unique.sort((left, right) => (rank[left] ?? 10) - (rank[right] ?? 10) || left.localeCompare(right));
  if (unique.length === 0) return 'unknown';
  if (unique.length === 1) return unique[0];
  return unique.join(' | ');
}

function wrapArray(inner) {
  return inner.includes(' ') || inner.includes('|') ? `(${inner})[]` : `${inner}[]`;
}

function draftTypes(value, options) {
  const interfaces = [];
  const usedNames = new Set();
  const warnings = [];
  let warnedDepth = false;

  const reserve = (base) => {
    const seed = toPascal(base);
    let name = seed;
    let index = 2;
    while (usedNames.has(name)) {
      name = `${seed}${index}`;
      index += 1;
    }
    usedNames.add(name);
    return name;
  };

  const typeFromValues = (values, label, depth, asItem) => {
    const objects = values.filter(isPlainObject);
    const arrays = values.filter(Array.isArray);
    const scalars = values.filter((item) => !isPlainObject(item) && !Array.isArray(item));
    const parts = [];

    if (objects.length) parts.push(objectType(objects, asItem ? singularPascal(label) : toPascal(label), depth));
    if (arrays.length) parts.push(arrayType(arrays.flat(), singularPascal(label), depth));
    scalars.forEach((item) => parts.push(scalarType(item)));
    return joinUnion(parts);
  };

  const arrayType = (items, itemName, depth) => {
    if (!items.length) {
      warnings.push('Empty arrays are typed as unknown[]. Add a sample item if you know the shape.');
      return 'unknown[]';
    }
    return wrapArray(typeFromValues(items, itemName, depth, true));
  };

  const objectType = (objects, suggestedName, depth) => {
    if (depth >= MAX_DEPTH) {
      if (!warnedDepth) {
        warnings.push('Objects nested deeper than 8 levels are typed as Record<string, unknown>.');
        warnedDepth = true;
      }
      return 'Record<string, unknown>';
    }

    const name = reserve(suggestedName);
    const record = { name, fields: [] };
    interfaces.push(record);

    const keys = new Map();
    objects.forEach((object) => {
      Object.entries(object).forEach(([key, fieldValue]) => {
        if (!keys.has(key)) keys.set(key, []);
        keys.get(key).push(fieldValue);
      });
    });

    record.fields = Array.from(keys.entries()).map(([key, fieldValues]) => ({
      key,
      optional: fieldValues.length < objects.length,
      type: typeFromValues(fieldValues, key, depth + 1, false),
    }));

    return name;
  };

  let rootType = 'unknown';
  let alias = '';

  if (isPlainObject(value)) {
    rootType = objectType([value], options.rootName, 0);
  } else if (Array.isArray(value)) {
    rootType = arrayType(value, options.rootName, 0);
    alias = usedNames.has(toPascal(options.rootName)) ? `${toPascal(options.rootName)}List` : reserve(options.rootName);
  } else {
    rootType = scalarType(value);
    alias = reserve(options.rootName);
  }

  const indent = '  ';
  const prefix = options.exported ? 'export ' : '';
  const readonly = options.readonly ? 'readonly ' : '';
  const blocks = interfaces.map((record) => {
    const body = record.fields.length
      ? record.fields.map((field) => `${indent}${readonly}${formatKey(field.key)}${field.optional ? '?' : ''}: ${field.type};`).join('\n')
      : `${indent}// no fields in the sample`;

    if (options.declaration === 'type') {
      return `${prefix}type ${record.name} = {\n${body}\n};`;
    }
    return `${prefix}interface ${record.name} {\n${body}\n}`;
  });

  if (alias) blocks.unshift(`${prefix}type ${alias} = ${rootType};`);

  const fieldCount = interfaces.reduce((sum, record) => sum + record.fields.length, 0);
  const optionalCount = interfaces.reduce((sum, record) => sum + record.fields.filter((field) => field.optional).length, 0);

  return {
    source: blocks.join('\n\n'),
    rootType: alias || rootType,
    interfaceCount: interfaces.length,
    fieldCount,
    optionalCount,
    warnings: Array.from(new Set(warnings)),
    interfaces,
  };
}

function TypeDraft() {
  const labelId = useId();
  const saved = useMemo(() => loadSaved(), []);
  const [text, setText] = useState(() => saved?.text || '');
  const [rootName, setRootName] = useState(() => saved?.rootName || 'Root');
  const [declaration, setDeclaration] = useState(() => saved?.declaration || 'interface');
  const [exported, setExported] = useState(() => saved?.exported !== false);
  const [readonly, setReadonly] = useState(() => saved?.readonly === true);
  const [status, setStatus] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        text: text.length > 20000 ? text.slice(0, 20000) : text,
        rootName,
        declaration,
        exported,
        readonly,
      }));
    } catch {
      // Ignore private-mode and quota failures. The draft still works for this visit.
    }
  }, [text, rootName, declaration, exported, readonly]);

  const draft = useMemo(() => {
    const trimmed = text.trim();
    if (!trimmed) return { empty: true };
    try {
      const value = JSON.parse(trimmed);
      return { empty: false, error: '', ...draftTypes(value, { rootName: rootName.trim() || 'Root', declaration, exported, readonly }) };
    } catch (error) {
      return { empty: false, error: error.message || 'That text is not valid JSON.', source: '' };
    }
  }, [text, rootName, declaration, exported, readonly]);

  const statCards = [
    { label: 'Root type', value: draft.empty || draft.error ? '—' : draft.rootType },
    { label: 'Interfaces', value: draft.empty || draft.error ? '—' : String(draft.interfaceCount) },
    { label: 'Fields', value: draft.empty || draft.error ? '—' : String(draft.fieldCount) },
    { label: 'Optional', value: draft.empty || draft.error ? '—' : String(draft.optionalCount) },
  ];

  const copySource = async () => {
    if (!draft.source) {
      setStatus(draft.error ? 'Fix the JSON before copying.' : 'Paste JSON to generate types.');
      return;
    }
    try {
      await navigator.clipboard.writeText(draft.source);
      setStatus('TypeScript copied.');
    } catch {
      setStatus('Clipboard is blocked in this browser. Select the types and copy them manually.');
    }
  };

  const pasteJson = async () => {
    try {
      const next = await navigator.clipboard.readText();
      if (!next.trim()) {
        setStatus('Clipboard is empty.');
        return;
      }
      setText(next);
      setStatus('JSON pasted from clipboard.');
    } catch {
      setStatus('Clipboard read is blocked. Paste into the field with Ctrl+V or ⌘V.');
    }
  };

  return (
    <section aria-labelledby={labelId} className="max-w-7xl mx-auto my-12 p-6 md:p-8 bg-white rounded-3xl shadow-[0_20px_50px_rgba(2,132,199,0.08)] border border-gray-100 overflow-hidden relative">
      <div aria-hidden="true" className="absolute top-0 right-0 w-96 h-96 bg-sky-50 rounded-full blur-3xl opacity-80 -mr-32 -mt-32 pointer-events-none" />
      <div aria-hidden="true" className="absolute bottom-0 left-0 w-80 h-80 bg-cyan-50 rounded-full blur-3xl opacity-70 -ml-24 -mb-24 pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-gray-100 gap-4">
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-tr from-sky-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-sky-600/20">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="16 18 22 12 16 6" />
              <polyline points="8 6 2 12 8 18" />
            </svg>
          </div>
          <div>
            <h2 id={labelId} className="text-3xl font-extrabold text-gray-900 tracking-tight">Type Draft</h2>
            <p className="text-gray-500 text-sm font-medium mt-0.5">Turn a JSON sample into TypeScript types in the browser</p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start shrink-0">
          <button type="button" onClick={() => { setText(SAMPLE); setRootName('User'); setStatus('Sample JSON loaded.'); }} className={`rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-bold text-sky-700 active:scale-95 transition-all ${FOCUS}`}>
            Sample
          </button>
          <button type="button" onClick={() => { setText(''); setStatus(''); }} className={`rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-500 active:scale-95 transition-all ${FOCUS}`}>
            Clear
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-3 min-w-0">
            <div className="text-lg sm:text-2xl font-black tabular-nums text-sky-950 truncate">{card.value}</div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-sky-800/80">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        <div className="lg:col-span-5 min-w-0 space-y-4">
          <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4 md:p-5">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={`${labelId}-json`} className="text-sm font-semibold text-gray-600">JSON sample</label>
              <button type="button" onClick={pasteJson} className={`rounded-lg px-3 py-1.5 text-xs font-bold text-sky-700 border border-sky-200 bg-white active:scale-95 transition-all ${FOCUS}`}>
                Paste
              </button>
            </div>
            <textarea
              id={`${labelId}-json`}
              value={text}
              onChange={(event) => { setText(event.target.value); setStatus(''); }}
              placeholder='Paste JSON, for example { "id": 1, "name": "Ada" }'
              spellCheck={false}
              rows={12}
              className={`mt-3 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs font-mono leading-6 text-gray-800 resize-y outline-none ${FOCUS}`}
            />
            {draft.error ? (
              <p className="mt-2 text-xs font-medium text-rose-600">{draft.error}</p>
            ) : (
              <p className="mt-2 text-xs font-medium text-gray-400">Keys missing from some array items become optional.</p>
            )}
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-4 md:p-5 space-y-4">
            <div>
              <label htmlFor={`${labelId}-name`} className="text-sm font-semibold text-gray-600">Root name</label>
              <input
                id={`${labelId}-name`}
                value={rootName}
                onChange={(event) => setRootName(event.target.value)}
                spellCheck={false}
                className={`mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-mono text-gray-800 outline-none ${FOCUS}`}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {DECLARATIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={declaration === item.id}
                  onClick={() => setDeclaration(item.id)}
                  className={`rounded-xl px-3 py-2 text-xs font-bold active:scale-95 transition-all ${FOCUS} ${declaration === item.id ? 'bg-sky-600 text-white' : 'border border-gray-200 bg-white text-gray-600'}`}
                >
                  {item.label}
                </button>
              ))}
              <button type="button" aria-pressed={exported} onClick={() => setExported((value) => !value)} className={`rounded-xl px-3 py-2 text-xs font-bold active:scale-95 transition-all ${FOCUS} ${exported ? 'bg-sky-600 text-white' : 'border border-gray-200 bg-white text-gray-600'}`}>
                Export
              </button>
              <button type="button" aria-pressed={readonly} onClick={() => setReadonly((value) => !value)} className={`rounded-xl px-3 py-2 text-xs font-bold active:scale-95 transition-all ${FOCUS} ${readonly ? 'bg-sky-600 text-white' : 'border border-gray-200 bg-white text-gray-600'}`}>
                Readonly
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 min-w-0 space-y-4">
          <div className="rounded-2xl bg-slate-900 p-4 md:p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-sky-300">TypeScript</h3>
              <button type="button" onClick={copySource} disabled={!draft.source} className={`rounded-lg px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-sky-300 hover:text-white disabled:opacity-40 ${FOCUS}`}>
                Copy
              </button>
            </div>
            <pre className="mt-3 max-h-[28rem] overflow-auto text-xs leading-6 font-mono text-sky-100 whitespace-pre-wrap">
              {draft.source || (draft.error ? '// fix the JSON to generate types' : '// paste JSON to generate types')}
            </pre>
          </div>

          {draft.warnings?.length ? (
            <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
              {draft.warnings.map((warning) => (
                <p key={warning} className="text-xs leading-relaxed text-amber-900">{warning}</p>
              ))}
            </div>
          ) : null}

          <p role="status" className="min-h-5 text-xs font-medium text-sky-700">{status}</p>
        </div>
      </div>
    </section>
  );
}

export default TypeDraft;
