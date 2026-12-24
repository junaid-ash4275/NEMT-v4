import { useId, useMemo, useState } from 'react';

const groups = { both: 'In both lists', left: 'Only in A', right: 'Only in B' };
const fieldClass = 'w-full min-w-0 rounded-xl border border-slate-300 p-3 font-mono text-sm font-normal text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-200';

function uniqueLines(input, ignoreCase) {
  const items = new Map();
  for (const line of input.split(/\r\n?|\n/)) {
    const value = line.trim();
    if (!value) continue;
    const key = ignoreCase ? value.toLowerCase() : value;
    if (!items.has(key)) items.set(key, value);
  }
  return items;
}

function compareLists(left, right, ignoreCase) {
  const a = uniqueLines(left, ignoreCase);
  const b = uniqueLines(right, ignoreCase);
  const results = { both: [], left: [], right: [] };
  for (const [key, value] of a) {
    if (b.has(key)) results.both.push(value);
    else results.left.push(value);
  }
  for (const [key, value] of b) {
    if (!a.has(key)) results.right.push(value);
  }
  return results;
}

export default function ListCompare() {
  const id = useId();
  const [left, setLeft] = useState('');
  const [right, setRight] = useState('');
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [group, setGroup] = useState('both');
  const [copyStatus, setCopyStatus] = useState(null);
  const results = useMemo(() => compareLists(left, right, ignoreCase), [left, right, ignoreCase]);
  const output = results[group].join('\n');

  function setLists(a, b) {
    setLeft(a);
    setRight(b);
    setGroup('both');
    setCopyStatus(null);
  }

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(output);
      setCopyStatus({ output, message: 'Result copied.' });
    } catch {
      setCopyStatus({ output, message: 'Select the result and copy it manually.' });
    }
  }

  return (
    <section aria-labelledby={id} className="bg-gradient-to-br from-sky-50 via-white to-blue-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl rounded-3xl border border-sky-100 bg-white p-5 text-slate-800 shadow-sm sm:p-8">
        <h2 id={id} className="text-3xl font-bold text-sky-900">List Compare</h2>
        <p className="mt-1 text-sm text-slate-600">Paste one item per line to find shared and missing entries. Blank lines, outer spaces, and repeats are ignored.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="grid min-w-0 gap-2 text-sm font-semibold">
            List A
            <textarea className={fieldClass} rows={5} spellCheck={false} placeholder="Paste the first list"
              value={left} onChange={(event) => { setLeft(event.target.value); setCopyStatus(null); }} />
          </label>
          <label className="grid min-w-0 gap-2 text-sm font-semibold">
            List B
            <textarea className={fieldClass} rows={5} spellCheck={false} placeholder="Paste the second list"
              value={right} onChange={(event) => { setRight(event.target.value); setCopyStatus(null); }} />
          </label>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="accent-sky-700" checked={ignoreCase}
            onChange={(event) => { setIgnoreCase(event.target.checked); setCopyStatus(null); }} />
          Ignore case
        </label>
        <div role="group" aria-label="Show results" className="mt-4 flex flex-wrap gap-2">
          {Object.entries(groups).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={group === key}
              onClick={() => { setGroup(key); setCopyStatus(null); }}
              className={`rounded-xl px-3 py-2 text-sm font-semibold ${group === key
                ? 'bg-sky-700 text-white' : 'bg-sky-50 text-sky-900 hover:bg-sky-100'}`}>
              {label} ({results[key].length})
            </button>
          ))}
        </div>
        <label className="mt-4 grid gap-2 text-sm font-semibold">
          {groups[group]}
          <textarea className={`${fieldClass} bg-slate-50`} rows={4} readOnly value={output}
            placeholder="No entries in this group" onFocus={(event) => event.target.select()} />
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <button type="button" onClick={copyResult} disabled={!output}
            className="rounded-xl bg-sky-700 px-4 py-2 font-semibold text-white hover:bg-sky-800 disabled:opacity-50">Copy result</button>
          <button type="button" onClick={() => setLists('Trip 101\nTrip 102\nTrip 103', 'Trip 102\nTrip 104\nTrip 101')}
            className="rounded-xl border border-slate-300 px-4 py-2 hover:bg-slate-50">Load example</button>
          <button type="button" onClick={() => setLists('', '')}
            className="rounded-xl border border-slate-300 px-4 py-2 hover:bg-slate-50">Clear lists</button>
          <span role="status" className="text-slate-600">{copyStatus?.output === output ? copyStatus.message : ''}</span>
        </div>
      </div>
    </section>
  );
}
