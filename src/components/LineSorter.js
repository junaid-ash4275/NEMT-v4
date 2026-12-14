import { useId, useMemo, useState } from 'react';

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const sample = 'Item 10\nItem 2\n\nItem 1\nItem 2';
const limit = 100000;

export default function LineSorter() {
  const id = useId();
  const [input, setInput] = useState('');
  const [order, setOrder] = useState('asc');
  const [unique, setUnique] = useState(false);
  const [status, setStatus] = useState('');

  const { lines, output } = useMemo(() => {
    const source = input.split(/\r\n?|\n/).map((line) => line.trim()).filter(Boolean);
    const lines = unique ? [...new Set(source)] : source;
    const direction = order === 'asc' ? 1 : -1;
    lines.sort((a, b) => direction * collator.compare(a, b));
    return { lines, output: lines.join('\n') };
  }, [input, order, unique]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setStatus('Sorted lines copied.');
    } catch {
      setStatus('Couldn’t copy automatically. Select and copy the result.');
    }
  };

  return (
    <section className="bg-gradient-to-br from-teal-50 via-white to-cyan-100 px-4 py-10 sm:px-6" aria-labelledby={id + '-title'}>
      <div className="mx-auto max-w-4xl rounded-3xl border border-teal-100 bg-white p-5 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-teal-700">Text utility</p>
        <h2 id={id + '-title'} className="mt-2 text-3xl font-bold text-slate-900">Line Sorter</h2>
        <p className="mt-1 text-sm text-slate-600">Sort a pasted list naturally, so Item 2 comes before Item 10.</p>
        <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-slate-700">
          <label className="flex items-center gap-2">
            Sort order
            <select value={order} onChange={(event) => { setOrder(event.target.value); setStatus(''); }} className="rounded-lg border border-slate-300 bg-white px-2 py-1">
              <option value="asc">A to Z</option>
              <option value="desc">Z to A</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={unique} onChange={(event) => { setUnique(event.target.checked); setStatus(''); }} className="accent-teal-700" />
            Remove exact duplicates
          </label>
        </div>
        <p className="mt-3 text-xs text-slate-600">Blank lines and surrounding spaces are removed. Sorting ignores case; duplicate matching does not.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <label className="grid gap-2 text-sm font-semibold text-slate-800">
            Input lines
            <textarea value={input} onChange={(event) => { setInput(event.target.value); setStatus(''); }} maxLength={limit} rows={6} placeholder="Paste one item per line" className="w-full rounded-xl border border-slate-300 p-3 font-mono font-normal focus:border-teal-600" />
          </label>
          <label className="grid gap-2 text-sm font-semibold text-slate-800">
            Sorted lines
            <textarea value={output} readOnly rows={6} className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono font-normal" />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <button type="button" onClick={copy} disabled={!output} className="rounded-xl bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800 disabled:opacity-50">Copy result</button>
          <button type="button" onClick={() => { setInput(sample); setStatus(''); }} className="rounded-xl border border-slate-300 px-4 py-2 text-slate-700">Load example</button>
          <button type="button" onClick={() => { setInput(''); setStatus(''); }} className="rounded-xl border border-slate-300 px-4 py-2 text-slate-700">Clear</button>
          <span className="text-slate-600" role="status">{status || (lines.length === 1 ? '1 line' : `${lines.length} lines`)}</span>
        </div>
      </div>
    </section>
  );
}
