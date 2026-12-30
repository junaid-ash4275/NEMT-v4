import { useId, useState } from 'react';

const initial = { last: '', current: '', interval: '', trip: '0' };
const example = { last: '40000', current: '44970', interval: '5000', trip: '42' };
const fields = [
  ['last', 'Odometer at last service'],
  ['current', 'Current odometer'],
  ['interval', 'Service interval (miles)'],
  ['trip', 'Planned trip (miles)'],
];
const format = new Intl.NumberFormat('en-US');

function checkMileage(values) {
  const inputs = Object.values(values);
  if (inputs.includes('')) return { message: 'Enter all four values. Use 0 for a trip with no planned mileage.' };
  if (inputs.some((value) => !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))) {
    return { message: 'Use whole, nonnegative miles for each field.' };
  }

  const last = Number(values.last);
  const current = Number(values.current);
  const interval = Number(values.interval);
  const trip = Number(values.trip);
  if (interval === 0) return { message: 'The service interval must be greater than zero.' };
  if (current < last) return { message: 'Current mileage cannot be lower than the last service reading.' };

  const due = last + interval;
  const projected = current + trip;
  if (!Number.isSafeInteger(due) || !Number.isSafeInteger(projected)) {
    return { message: 'The calculated odometer reading is too large.' };
  }
  return { due, projected, now: due - current, after: due - projected };
}

function describeBalance(remaining) {
  if (remaining === 0) return 'Due at this reading';
  const distance = Math.abs(remaining);
  return `${format.format(distance)} ${distance === 1 ? 'mile' : 'miles'} ${remaining > 0 ? 'remaining' : 'past due'}`;
}

export default function ServiceMileageCheck() {
  const title = useId();
  const [values, setValues] = useState(initial);
  const result = checkMileage(values);

  return (
    <section aria-labelledby={title} className="bg-gradient-to-br from-blue-50 via-white to-indigo-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-3xl border border-blue-100 bg-white p-5 text-slate-800 shadow-sm sm:p-8">
        <h2 id={title} className="text-3xl font-bold text-blue-900">Service Mileage Check</h2>
        <p className="mt-1 text-sm text-slate-600">Check a trip against your vehicle’s mileage interval. Enter whole miles and include empty driving in the planned trip.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {fields.map(([key, label]) => (
            <label key={key} className="block min-w-0 text-sm font-semibold">
              {label}
              <input type="number" min={key === 'interval' ? 1 : 0} step="1" inputMode="numeric" value={values[key]}
                onChange={(event) => {
                  const value = event.target.value;
                  setValues((previous) => ({ ...previous, [key]: value }));
                }}
                className="mt-1 block w-full rounded-lg border border-blue-200 bg-white p-2.5 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600" />
            </label>
          ))}
        </div>
        <div role="status" className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-blue-950">
          {result.message ? <p className="text-sm">{result.message}</p> : (
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-semibold">Next service reading</dt>
                <dd className="mt-1 break-words text-xl font-bold tabular-nums">{format.format(result.due)} mi</dd>
              </div>
              <div>
                <dt className="text-sm font-semibold">Projected odometer</dt>
                <dd className="mt-1 break-words text-xl font-bold tabular-nums">{format.format(result.projected)} mi</dd>
              </div>
              {['now', 'after'].map((key) => (
                <div key={key}>
                  <dt className="text-sm font-semibold">{key === 'now' ? 'Before trip' : 'After trip'}</dt>
                  <dd className={`mt-1 font-bold ${result[key] <= 0 ? 'text-amber-900' : 'text-blue-900'}`}>{describeBalance(result[key])}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
          <button type="button" onClick={() => setValues(example)}
            className="rounded-xl bg-blue-700 px-4 py-2 text-white hover:bg-blue-800">Load example trip</button>
          <button type="button" onClick={() => setValues(initial)}
            className="rounded-xl border border-slate-300 px-4 py-2 hover:bg-slate-50">Reset mileage check</button>
        </div>
      </div>
    </section>
  );
}
