import { useId, useState } from 'react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const fieldClass = 'mt-1 w-full min-w-0 rounded-lg border border-gray-300 bg-white p-2 text-gray-900 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-200';

function emptyWeek() {
  return DAYS.map(() => ({ start: '', end: '', breakTime: '' }));
}

function exampleWeek() {
  return emptyWeek().map((shift, index) => index < 5 ? { start: '09:00', end: '17:30', breakTime: '30' } : shift);
}

function clockMinutes(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function workedMinutes({ start, end, breakTime }) {
  if (!start && !end && breakTime === '') return { blank: true };
  const from = clockMinutes(start);
  const until = clockMinutes(end);
  if (from === null || until === null) return { error: 'Enter both times.' };

  const elapsed = until < from ? until + 1440 - from : until - from;
  const unpaid = Number(breakTime);
  if (!Number.isInteger(unpaid) || unpaid < 0 || unpaid > elapsed) {
    return { error: 'Break must be whole minutes within the shift.' };
  }

  return { minutes: elapsed - unpaid };
}

function formatMinutes(minutes) {
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export default function WeeklyTimesheet() {
  const title = useId();
  const [week, setWeek] = useState(emptyWeek);
  const results = week.map(workedMinutes);
  const total = results.reduce((sum, result) => sum + (result.minutes ?? 0), 0);
  const invalidDays = DAYS.filter((day, index) => results[index].error);

  const fields = [
    { key: 'start', label: 'Start', type: 'time' },
    { key: 'end', label: 'End', type: 'time' },
    { key: 'breakTime', label: 'Unpaid break (min)', type: 'number', min: 0, step: 1 },
  ];

  function change(index, key, value) {
    setWeek((previous) => previous.map((shift, position) => index === position ? { ...shift, [key]: value } : shift));
  }

  return (
    <section aria-labelledby={title}
      className="m-5 rounded-2xl bg-gradient-to-br from-violet-700 via-indigo-600 to-blue-700 p-5 shadow-2xl sm:p-8">
      <div className="mx-auto max-w-4xl rounded-xl bg-white p-5 text-gray-800 shadow-xl sm:p-8">
        <header className="mb-5">
          <h2 id={title} className="text-3xl font-bold text-violet-800">Weekly Timesheet</h2>
          <p className="mt-1 text-sm text-gray-600">Add one shift per day to total your working hours after unpaid breaks.</p>
          <p className="mt-1 text-sm text-gray-600">Earlier end times count as overnight shifts. Equal times count as zero hours.</p>
        </header>
        <div className="space-y-3">
          {DAYS.map((day, index) => (
            <fieldset key={day} className="min-w-0 rounded-xl border border-violet-100 bg-violet-50 p-3">
              <legend className="px-1 text-sm font-semibold text-violet-900">{day}</legend>
              <div className="grid gap-3 sm:grid-cols-4">
                {fields.map(({ key, label, type, min, step }) => (
                  <label className="block min-w-0 text-sm font-semibold" key={key}>
                    {label}
                    <input className={fieldClass} type={type} min={min} step={step} value={week[index][key]}
                      onChange={(event) => change(index, key, event.target.value)} />
                  </label>
                ))}
                <div className="text-sm">
                  <p className="font-semibold text-violet-900">Worked</p>
                  <p className={`mt-2 ${results[index].error ? 'text-red-800' : 'font-semibold tabular-nums text-violet-950'}`}>
                    {results[index].error || (results[index].blank ? '—' : formatMinutes(results[index].minutes))}
                  </p>
                </div>
              </div>
            </fieldset>
          ))}
        </div>
        <div role="status" className="mt-5 rounded-xl border border-violet-100 bg-violet-50 p-4 text-violet-950">
          {invalidDays.length ? (
            <p className="text-sm font-semibold text-red-800">Complete or correct {invalidDays.join(', ')} to see the weekly total.</p>
          ) : (
            <>
              <p className="text-sm font-semibold">Weekly total</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{formatMinutes(total)}</p>
              <p className="mt-1 text-sm">{(total / 60).toFixed(2)} decimal hours</p>
            </>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setWeek(exampleWeek())}
            className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800">Try example</button>
          <button type="button" onClick={() => setWeek(emptyWeek())}
            className="rounded-lg border border-violet-200 px-4 py-2 text-sm font-semibold text-violet-800 hover:bg-violet-50">Clear</button>
        </div>
      </div>
    </section>
  );
}
