import { useId, useMemo, useState } from 'react';

const example = 'D-12, TR-101, 2027-01-04 08:00, 2027-01-04 09:00\nD-12, TR-102, 2027-01-04 09:10, 2027-01-04 10:00\nD-12, TR-103, 2027-01-04 09:45, 2027-01-04 10:30\nD-24, TR-104, 2027-01-04 08:30, 2027-01-04 09:15';

// Treat timestamps as wall-clock minutes in one shared zone, not browser-local dates.
function parseMinute(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T]([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  const [, y, m, d, h, min] = match.map(Number);
  if (y < 1000) return null;
  const time = Date.UTC(y, m - 1, d, h, min);
  const date = new Date(time);
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return time / 60000;
}

function analyze(input, buffer) {
  const entries = [];
  const errors = [];
  input.split(/\r\n?|\n/).forEach((line, index) => {
    if (!line.trim()) return;
    const fields = line.split(',').map((field) => field.trim());
    const [driver, trip, startText, endText] = fields;
    const start = parseMinute(startText || '');
    const end = parseMinute(endText || '');
    if (fields.length !== 4 || !driver || !trip || start === null || end === null || end <= start) {
      errors.push(index + 1);
      return;
    }
    entries.push({ driver, trip, start, end, line: index + 1 });
  });
  if (!/^\d+$/.test(buffer) || Number(buffer) > 720) return { entries, errors, conflicts: [], invalidBuffer: true };
  const groups = new Map();
  entries.forEach((entry) => {
    if (!groups.has(entry.driver)) groups.set(entry.driver, []);
    groups.get(entry.driver).push(entry);
  });
  const conflicts = [];
  groups.forEach((group) => {
    group.sort((a, b) => a.start - b.start || a.line - b.line);
    for (let i = 0; i < group.length; i += 1) {
      for (let j = i + 1; j < group.length; j += 1) {
        const first = group[i];
        const second = group[j];
        const gap = second.start - first.end;
        if (gap >= Number(buffer)) break;
        const overlap = Math.max(0, Math.min(first.end, second.end) - second.start);
        conflicts.push({ first, second, overlap, missing: gap < 0 ? 0 : Number(buffer) - gap });
      }
    }
  });
  return { entries, errors, conflicts, invalidBuffer: false };
}

export default function DriverScheduleCheck() {
  const title = useId();
  const [input, setInput] = useState('');
  const [buffer, setBuffer] = useState('15');
  const result = useMemo(() => analyze(input, buffer), [input, buffer]);

  return (
    <section aria-labelledby={title} className="mx-auto max-w-3xl px-4 pt-8">
      <div className="rounded-2xl border border-sky-100 bg-white p-5 text-gray-800 shadow-sm sm:p-6">
        <h2 id={title} className="text-2xl font-bold text-sky-900">Driver Schedule Check</h2>
        <p className="mt-1 text-sm text-gray-600">Find overlapping trips or insufficient turnaround time for the same driver. Use one local time zone for all entries.</p>
        <div className="mt-4 grid gap-3 rounded-xl border border-sky-100 bg-sky-50 p-4">
          <label className="block text-sm font-semibold">
            Trip schedule
            <span className="mt-1 block font-normal text-gray-600">One line per trip: driver ID, trip ID, start, end. Use YYYY-MM-DD HH:mm.</span>
            <textarea rows={6} value={input} onChange={(event) => setInput(event.target.value)}
              spellCheck={false} className="mt-2 block w-full rounded-lg border border-sky-200 bg-white p-2 font-mono text-sm font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600" />
          </label>
          <label className="block text-sm font-semibold">
            Minimum turnaround (minutes)
            <input type="number" min="0" max="720" step="1" value={buffer} onChange={(event) => setBuffer(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-sky-200 bg-white p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 sm:max-w-xs" />
          </label>
        </div>
        <div role="status" className="mt-4 rounded-lg border border-sky-100 p-3 text-sm">
          {result.invalidBuffer ? 'Enter a whole turnaround time from 0 to 720 minutes.' :
            !input.trim() ? 'Enter a schedule to check for conflicts.' :
              <><p className="font-semibold text-sky-900">Valid trips: {result.entries.length} · Conflicts: {result.conflicts.length}</p>
                {result.errors.length > 0 && <p className="mt-1 text-red-800">Invalid lines: {result.errors.join(', ')}. Check IDs and dates; end must be after start.</p>}
                {result.entries.length > 0 && !result.conflicts.length && <p className="mt-1 text-sky-900">No conflicts among valid trips.</p>}</>}
        </div>
        {!result.invalidBuffer && result.conflicts.length > 0 && (
          <ul className="mt-3 space-y-2 text-sm">
            {result.conflicts.map(({ first, second, overlap, missing }) => (
              <li key={first.line + '-' + second.line} className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-950">
                <strong>{first.driver}: {first.trip} / {second.trip}</strong>
                <span className="block">Lines {first.line} and {second.line} · {overlap > 0 ? overlap + ' min overlap' : missing + ' min short of turnaround'}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => { setInput(example); setBuffer('15'); }}
            className="rounded-lg bg-sky-100 px-3 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-200">Load schedule example</button>
          <button type="button" onClick={() => { setInput(''); setBuffer('15'); }}
            className="rounded-lg border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-50">Reset schedule</button>
        </div>
      </div>
    </section>
  );
}
