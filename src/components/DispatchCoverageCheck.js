import { useId, useState } from 'react';

const empty = { start: '', end: '', shifts: '' };
const example = { start: '21:00', end: '02:00+1', shifts: '20:30-23:15\n23:45-00:50+1\n00:40+1-02:30+1' };
const field = 'mt-1 block w-full min-w-0 rounded-lg border border-sky-200 bg-white p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600';

function readTime(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(\+1)?$/.exec(value.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) + (match[3] ? 1440 : 0) : null;
}

function showTime(minutes) {
  const hh = String(Math.floor(minutes / 60) % 24).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return hh + ':' + mm + (minutes >= 1440 ? ' (next day)' : '');
}

const minutesText = (minutes) => minutes + (minutes === 1 ? ' minute' : ' minutes');

function calculate({ start, end, shifts }) {
  if (!start.trim() || !end.trim()) return { message: 'Enter the dispatch window to check coverage.' };
  const from = readTime(start);
  const to = readTime(end);
  if (from === null || to === null) return { message: 'Use 24-hour times like 21:00 or 02:00+1.' };
  if (to <= from || to - from > 1440) return { message: 'The window must end after it starts and be no longer than 24 hours.' };

  const intervals = [];
  const lines = shifts.split('\n');
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue;
    const parts = line.split('-');
    const left = readTime(parts[0]);
    const right = parts.length === 2 ? readTime(parts[1]) : null;
    if (left === null || right === null || right <= left) {
      return { message: 'Shift line ' + (index + 1) + ': use start-end and add +1 to next-day times.' };
    }
    const clipped = [Math.max(left, from), Math.min(right, to)];
    if (clipped[0] < clipped[1]) intervals.push(clipped);
  }

  let cursor = from;
  const gaps = [];
  intervals.sort((a, b) => a[0] - b[0]);
  for (const [left, right] of intervals) {
    if (left > cursor) gaps.push([cursor, left]);
    cursor = Math.max(cursor, right);
  }
  if (cursor < to) gaps.push([cursor, to]);
  const uncovered = gaps.reduce((sum, [left, right]) => sum + right - left, 0);
  return {
    message: uncovered ? minutesText(uncovered) + ' uncovered across ' + gaps.length + (gaps.length === 1 ? ' gap.' : ' gaps.') : 'The entire dispatch window is covered.',
    gaps,
    covered: to - from - uncovered,
    total: to - from,
  };
}

export default function DispatchCoverageCheck() {
  const id = useId();
  const [values, setValues] = useState(empty);
  const result = calculate(values);
  const change = (key) => (event) => {
    const { value } = event.target;
    setValues((previous) => ({ ...previous, [key]: value }));
  };

  return (
    <section aria-labelledby={id} className="mx-auto max-w-3xl px-4 pt-8">
      <div className="rounded-2xl border border-sky-100 bg-white p-5 text-gray-800 shadow-sm sm:p-6">
        <h2 id={id} className="text-2xl font-bold text-sky-900">Dispatch Coverage Check</h2>
        <p className="mb-4 mt-1 text-sm text-gray-600">Find handoff gaps when no dispatcher is scheduled. Use one local time zone and add +1 after midnight, like 02:00+1.</p>
        <div className="grid gap-3 rounded-xl border border-sky-100 bg-sky-50 p-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Window starts
            <input className={field} placeholder="21:00" value={values.start} onChange={change('start')} />
          </label>
          <label className="block text-sm font-semibold">
            Window ends
            <input className={field} placeholder="02:00+1" value={values.end} onChange={change('end')} />
          </label>
          <label className="block text-sm font-semibold sm:col-span-2">
            Dispatcher shifts (one per line)
            <textarea className={field + ' font-mono'} placeholder="21:00-23:15" rows={3} value={values.shifts} onChange={change('shifts')} spellCheck={false} />
          </label>
        </div>
        <div className="mt-4 rounded-xl border border-sky-100 p-4" role="status">
          <p className={'font-semibold ' + (result.gaps?.length ? 'text-red-800' : 'text-sky-900')}>{result.message}</p>
          {result.gaps && <p className="mt-1 text-sm text-gray-700">{result.covered} of {result.total} minutes covered.</p>}
          {result.gaps?.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700">
              {result.gaps.map(([left, right]) => (
                <li key={left}>{showTime(left)} to {showTime(right)} ({minutesText(right - left)})</li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="rounded-lg bg-sky-100 px-3 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-200" type="button" onClick={() => setValues(example)}>Try overnight example</button>
          <button className="rounded-lg border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-50" type="button" onClick={() => setValues(empty)}>Clear coverage check</button>
        </div>
      </div>
    </section>
  );
}
