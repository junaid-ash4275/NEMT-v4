import { useId, useState } from 'react';

const initial = { scheduled: '', arrival: '', boarding: '', grace: '0' };
const example = {
  scheduled: '2026-12-28T23:55',
  arrival: '2026-12-28T23:45',
  boarding: '2026-12-29T00:12',
  grace: '10',
};
const fields = [
  ['scheduled', 'Scheduled pickup'],
  ['arrival', 'Vehicle arrival'],
  ['boarding', 'Boarding started'],
  ['grace', 'Grace period (minutes)'],
];

function calculateWait({ scheduled, arrival, boarding, grace }) {
  if (!scheduled || !arrival || !boarding || grace === '') {
    return { message: 'Enter all three times and your grace period to see the breakdown.' };
  }
  if (!/^\d+$/.test(grace) || !Number.isSafeInteger(Number(grace))) {
    return { message: 'Enter a grace period in whole minutes of zero or more.' };
  }

  // Compare the entered wall-clock times independently of the browser's time zone.
  const times = [scheduled, arrival, boarding].map((value) => Date.parse(value + 'Z') / 60000);
  if (!times.every(Number.isInteger)) return { message: 'Use valid dates and times with whole minutes.' };
  const [pickup, arrived, boarded] = times;
  if (boarded < arrived) return { message: 'Boarding must be at or after arrival. Check the date for overnight trips.' };

  const wait = Math.max(0, boarded - Math.max(pickup, arrived));
  return {
    breakdown: [
      ['Time on site', boarded - arrived],
      ['Wait from later of pickup or arrival', wait],
      ['Beyond grace period', Math.max(0, wait - Number(grace))],
    ],
  };
}

export default function PickupWaitCalculator() {
  const title = useId();
  const [values, setValues] = useState(initial);
  const result = calculateWait(values);

  return (
    <section aria-labelledby={title} className="bg-gradient-to-br from-teal-50 via-white to-cyan-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-3xl border border-teal-100 bg-white p-5 text-slate-800 shadow-sm sm:p-8">
        <h2 id={title} className="text-3xl font-bold text-teal-900">Pickup Wait Calculator</h2>
        <p className="mt-1 text-sm text-slate-600">Waiting starts at the scheduled pickup or vehicle arrival, whichever comes later. Use local clock times and include the date for each stop.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {fields.map(([key, label]) => (
            <label key={key} className="block min-w-0 text-sm font-semibold">
              {label}
              <input type={key === 'grace' ? 'number' : 'datetime-local'} value={values[key]}
                min={key === 'grace' ? 0 : undefined} step={key === 'grace' ? 1 : 60}
                onChange={(event) => {
                  const value = event.target.value;
                  setValues((previous) => ({ ...previous, [key]: value }));
                }}
                className="mt-1 block w-full min-w-0 rounded-lg border border-teal-200 bg-white p-2.5 font-normal text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-200" />
            </label>
          ))}
        </div>
        <div role="status" className="mt-5 rounded-xl border border-teal-100 bg-teal-50 p-4 text-teal-950">
          {result.message ? <p className="text-sm">{result.message}</p> : (
            <dl className="grid gap-4 sm:grid-cols-3">
              {result.breakdown.map(([label, minutes]) => (
                <div key={label}>
                  <dt className="text-sm font-semibold text-teal-800">{label}</dt>
                  <dd className="mt-1 text-xl font-bold tabular-nums">{minutes.toLocaleString()} min</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
          <button type="button" onClick={() => setValues(example)}
            className="rounded-xl bg-teal-700 px-4 py-2 text-white hover:bg-teal-800">Try overnight example</button>
          <button type="button" onClick={() => setValues(initial)}
            className="rounded-xl border border-slate-300 px-4 py-2 hover:bg-slate-50">Reset wait calculator</button>
        </div>
      </div>
    </section>
  );
}
