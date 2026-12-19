import { useId, useState } from 'react';

const WEEKENDS = {
  'sat-sun': { label: 'Saturday and Sunday', days: [6, 0] },
  'fri-sat': { label: 'Friday and Saturday', days: [5, 6] },
  sun: { label: 'Sunday only', days: [0] },
};
const initial = { start: '', days: '5', weekend: 'sat-sun', holidays: '' };
const fieldClass = 'mt-1 w-full min-w-0 rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200';
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' });

function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

function calculateDeadline({ start, days, weekend, holidays }) {
  if (!start || days === '') return { message: 'Enter a start date and number of business days.' };
  const date = parseDate(start);
  if (!date) return { message: 'Enter a valid start date between years 0001 and 9999.' };
  const count = Number(days);
  if (!Number.isInteger(count) || count < 1 || count > 3660) {
    return { message: 'Enter a whole number of business days from 1 to 3660.' };
  }

  const holidayDates = new Set(holidays.split(/[\s,]+/).filter(Boolean));
  if ([...holidayDates].some((value) => !parseDate(value))) {
    return { message: 'Enter valid holiday dates in YYYY-MM-DD format.' };
  }

  let remaining = count;
  let elapsed = 0;
  const weekendDays = WEEKENDS[weekend].days;
  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (date.getUTCFullYear() > 9999) return { message: 'The deadline is beyond year 9999.' };
    elapsed += 1;
    if (!weekendDays.includes(date.getUTCDay()) && !holidayDates.has(date.toISOString().slice(0, 10))) {
      remaining -= 1;
    }
  }
  return { date, elapsed };
}

export default function BusinessDayPlanner() {
  const title = useId();
  const [values, setValues] = useState(initial);
  const result = calculateDeadline(values);

  function change(field, value) {
    setValues((previous) => ({ ...previous, [field]: value }));
  }

  return (
    <section aria-labelledby={title}
      className="m-5 rounded-2xl bg-gradient-to-br from-emerald-700 via-green-600 to-teal-700 p-5 shadow-2xl sm:p-8">
      <div className="mx-auto max-w-3xl rounded-xl bg-white p-5 text-gray-800 shadow-xl sm:p-8">
        <header className="mb-5">
          <h2 id={title} className="text-3xl font-bold text-emerald-800">Business Day Planner</h2>
          <p className="mt-1 text-sm text-gray-600">Find a deadline that skips weekends and holidays.</p>
        </header>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block min-w-0 text-sm font-semibold">
            Start date
            <input className={fieldClass} type="date" min="0001-01-01" max="9999-12-31" value={values.start}
              onChange={(event) => change('start', event.target.value)} />
          </label>
          <label className="block min-w-0 text-sm font-semibold">
            Business days after start
            <input className={fieldClass} type="number" min="1" max="3660" step="1" value={values.days}
              onChange={(event) => change('days', event.target.value)} />
          </label>
          <label className="block text-sm font-semibold">
            Weekend days
            <select className={fieldClass} value={values.weekend} onChange={(event) => change('weekend', event.target.value)}>
              {Object.entries(WEEKENDS).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <div>
            <label htmlFor={`${title}-holidays`} className="block text-sm font-semibold">Holidays (optional)</label>
            <textarea id={`${title}-holidays`} className={fieldClass} rows={2} maxLength={6000} placeholder="2027-01-01, 2027-01-04"
              value={values.holidays} aria-describedby={`${title}-holiday-help`}
              onChange={(event) => change('holidays', event.target.value)} />
            <span id={`${title}-holiday-help`} className="mt-1 block text-xs font-normal text-gray-600">Separate YYYY-MM-DD dates with commas or new lines.</span>
          </div>
        </div>
        <div role="status" className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-emerald-950">
          {result.message ? <p className="text-sm">{result.message}</p> : (
            <>
              <p className="text-sm font-semibold">Deadline</p>
              <time dateTime={result.date.toISOString().slice(0, 10)} className="mt-1 block text-xl font-bold">{dateFormat.format(result.date)}</time>
              <p className="mt-1 text-sm">{result.elapsed} calendar {result.elapsed === 1 ? 'day' : 'days'} after the start date.</p>
            </>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setValues({ ...initial, start: '2026-12-24', holidays: '2026-12-25' })}
            className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">Try example</button>
          <button type="button" onClick={() => setValues(initial)}
            className="rounded-lg border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">Clear</button>
        </div>
      </div>
    </section>
  );
}
