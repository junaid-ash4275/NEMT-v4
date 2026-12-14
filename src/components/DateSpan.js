import { useId, useState } from 'react';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const field = 'block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600';

function utcDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return null;
  const date = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date.getTime() / MS_PER_DAY;
}

export default function DateSpan() {
  const id = useId();
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [inclusive, setInclusive] = useState(false);
  const a = utcDay(start);
  const b = utcDay(end);
  const error = (start && a === null) || (end && b === null)
    ? 'Enter valid dates between years 0001 and 9999.'
    : a !== null && b !== null && b < a ? 'End date must be on or after the start date.' : '';
  const total = !error && a !== null && b !== null ? b - a + Number(inclusive) : null;
  const weeks = Math.floor((total ?? 0) / 7);
  const remainder = (total ?? 0) % 7;

  return (
    <section aria-labelledby={id + '-title'} className="bg-gradient-to-br from-indigo-50 via-white to-violet-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-700">Calendar utility</p>
        <h2 id={id + '-title'} className="mt-2 text-3xl font-bold text-slate-900">Date Span</h2>
        <p className="mt-1 text-sm text-slate-600">Count calendar days between two dates.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="grid min-w-0 gap-2 text-sm font-semibold text-slate-800">
            Start date
            <input type="date" value={start} min="0001-01-01" max="9999-12-31" onChange={(event) => setStart(event.target.value)} className={field} />
          </label>
          <label className="grid min-w-0 gap-2 text-sm font-semibold text-slate-800">
            End date
            <input type="date" value={end} min="0001-01-01" max="9999-12-31" onChange={(event) => setEnd(event.target.value)} className={field} />
          </label>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={inclusive} onChange={(event) => setInclusive(event.target.checked)} className="accent-indigo-700" />
          Count both start and end dates
        </label>
        <div role="status" className="mt-5 rounded-2xl bg-indigo-50 p-4 text-sm text-indigo-950">
          {error ? <p className="text-red-800">{error}</p> : total === null ? <p>Select two dates to see the result.</p> : (
            <>
              <p className="text-2xl font-bold">{total.toLocaleString('en-US')} {total === 1 ? 'day' : 'days'}</p>
              <p>{weeks.toLocaleString('en-US')} {weeks === 1 ? 'week' : 'weeks'} and {remainder} {remainder === 1 ? 'day' : 'days'}</p>
            </>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <button type="button" onClick={() => { setStart('2024-02-23'); setEnd('2024-03-02'); setInclusive(false); }} className="rounded-xl bg-indigo-700 px-4 py-2 font-semibold text-white hover:bg-indigo-800">Load example</button>
          <button type="button" onClick={() => { setStart(''); setEnd(''); setInclusive(false); }} className="rounded-xl border border-slate-300 px-4 py-2 text-slate-700">Clear</button>
        </div>
      </div>
    </section>
  );
}
