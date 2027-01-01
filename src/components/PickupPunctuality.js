import { useId, useMemo, useState } from 'react';
import parseMinute from './parseMinute';

const example = `2027-01-04 08:00, 2027-01-04 07:52
2027-01-04 09:30, 2027-01-04 09:35
2027-01-04 11:00, 2027-01-04 11:13
2027-01-04 23:55, 2027-01-05 00:05`;
const field = 'mt-1 block w-full min-w-0 rounded-lg border border-indigo-200 bg-white p-2.5 font-mono text-sm font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500';

function summarize(input, early, late) {
  if ([early, late].some((value) => !/^\d+$/.test(value) || Number(value) > 1440)) {
    return { message: 'Enter whole minutes from 0 to 1,440 for each allowance.' };
  }
  const errors = [];
  const exceptions = [];
  let total = 0;
  let earlyCount = 0;
  input.split(/\r\n?|\n/).forEach((line, index) => {
    if (!line.trim()) return;
    const fields = line.split(/[,\t]/).map((value) => value.trim());
    const scheduled = parseMinute(fields[0]);
    const actual = parseMinute(fields[1] || '');
    if (fields.length !== 2 || scheduled === null || actual === null) {
      errors.push(index + 1);
      return;
    }
    total += 1;
    const difference = actual - scheduled;
    if (difference >= -Number(early) && difference <= Number(late)) return;
    if (difference < 0) earlyCount += 1;
    exceptions.push({ line: index + 1, difference });
  });
  if (errors.length) return { message: 'Check the dates and times on ' + (errors.length === 1 ? 'line ' : 'lines ') + errors.join(', ') + '.' };
  if (!total) return { message: 'Paste pickup times or load the example to see the report.' };
  const onTime = total - exceptions.length;
  return { total, onTime, earlyCount, lateCount: exceptions.length - earlyCount, exceptions };
}

export default function PickupPunctuality() {
  const id = useId();
  const [input, setInput] = useState('');
  const [early, setEarly] = useState('5');
  const [late, setLate] = useState('10');
  const report = useMemo(() => summarize(input, early, late), [input, early, late]);

  return (
    <section aria-labelledby={id} className="bg-gradient-to-br from-indigo-50 via-white to-sky-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-3xl border border-indigo-100 bg-white p-5 text-slate-800 shadow-sm sm:p-8">
        <h2 id={id} className="text-3xl font-bold text-indigo-900">Pickup Punctuality Report</h2>
        <p className="mt-1 text-sm text-slate-600">Compare scheduled and actual pickups using your own early and late allowances. Both limits count as on time.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">Early allowance (minutes)
            <input type="number" min="0" max="1440" step="1" className={field} value={early} onChange={(event) => setEarly(event.target.value)} />
          </label>
          <label className="text-sm font-semibold">Late allowance (minutes)
            <input type="number" min="0" max="1440" step="1" className={field} value={late} onChange={(event) => setLate(event.target.value)} />
          </label>
        </div>
        <label className="mt-4 block text-sm font-semibold">
          Scheduled and actual pickup times
          <textarea className={field} rows={5} value={input} aria-describedby={id + '-help'} spellCheck={false}
            placeholder="2027-01-04 08:00, 2027-01-04 08:05" onChange={(event) => setInput(event.target.value)} />
        </label>
        <p id={id + '-help'} className="mt-1 text-xs text-slate-600">One pair per line, separated by a comma or tab. Use YYYY-MM-DD HH:mm in the same local time zone. Include the next date for overnight pickups.</p>
        <div role="status" className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-indigo-950">
          {report.message ? <p className="break-words text-sm">{report.message}</p> : (
            <>
              <p className="text-xl font-bold tabular-nums">{report.onTime} of {report.total} on time ({(100 * report.onTime / report.total).toFixed(1)}%)</p>
              <p className="mt-1 text-sm">Early: {report.earlyCount} · Late: {report.lateCount}</p>
              {report.exceptions.length > 0 && (
                <ul className="mt-3 max-h-48 space-y-1 overflow-auto border-t border-indigo-200 pt-2 text-sm">
                  {report.exceptions.map(({ line, difference }) => (
                    <li key={line}>Line {line}: {Math.abs(difference)} min {difference < 0 ? 'early' : 'late'}</li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
          <button type="button" onClick={() => { setInput(example); setEarly('5'); setLate('10'); }}
            className="rounded-xl bg-indigo-700 px-4 py-2 text-white hover:bg-indigo-800">Load pickup example</button>
          <button type="button" onClick={() => setInput('')}
            className="rounded-xl border border-slate-300 px-4 py-2 hover:bg-slate-50">Clear pickup times</button>
        </div>
      </div>
    </section>
  );
}
