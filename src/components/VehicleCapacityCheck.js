import { useId, useState } from 'react';

const empty = { seats: '', spaces: '', seated: '', wheelchairs: '', attendants: '0' };
const example = { seats: '4', spaces: '1', seated: '2', wheelchairs: '2', attendants: '1' };
const groups = [
  { title: 'Vehicle capacity', fields: [['seats', 'Passenger seats'], ['spaces', 'Wheelchair spaces']] },
  { title: 'Trip requirements', fields: [['seated', 'Riders using seats'], ['wheelchairs', 'Riders staying in wheelchairs'], ['attendants', 'Attendants using seats']] },
];

function checkCapacity(values) {
  const entries = Object.values(values);
  if (entries.includes('')) return { message: 'Fill in each count. Enter zero where none are needed.' };
  if (entries.some((value) => !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))) {
    return { message: 'Use whole numbers of zero or more.' };
  }
  const seatsNeeded = Number(values.seated) + Number(values.attendants);
  if (!Number.isSafeInteger(seatsNeeded)) return { message: 'The combined seat count is too large.' };
  if (seatsNeeded === 0 && Number(values.wheelchairs) === 0) return { message: 'Enter at least one passenger or attendant.' };

  const seatsLeft = Number(values.seats) - seatsNeeded;
  const spacesLeft = Number(values.spaces) - Number(values.wheelchairs);
  return { seatsLeft, spacesLeft, fits: seatsLeft >= 0 && spacesLeft >= 0 };
}

function balance(value, label) {
  const count = Math.abs(value);
  return `${count} ${label}${count === 1 ? '' : 's'} ${value < 0 ? 'short' : 'remaining'}`;
}

export default function VehicleCapacityCheck() {
  const title = useId();
  const [values, setValues] = useState(empty);
  const result = checkCapacity(values);

  return (
    <section aria-labelledby={title} className="bg-gradient-to-br from-indigo-50 via-white to-sky-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-3xl border border-indigo-100 bg-white p-5 text-slate-800 shadow-sm sm:p-8">
        <h2 id={title} className="text-3xl font-bold text-indigo-900">Vehicle Capacity Check</h2>
        <p className="mt-1 text-sm text-slate-600">Check everyone traveling together against the vehicle’s current layout. Exclude the driver and count each rider once.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {groups.map(({ title: heading, fields }) => (
            <fieldset key={heading} className="min-w-0 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
              <legend className="px-1 font-bold text-indigo-900">{heading}</legend>
              {fields.map(([key, label]) => (
                <label key={key} className="mb-3 block text-sm font-semibold last:mb-0">
                  {label}
                  <input type="number" min="0" step="1" inputMode="numeric" value={values[key]}
                    onChange={(event) => {
                      const value = event.target.value;
                      setValues((current) => ({ ...current, [key]: value }));
                    }}
                    className="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2.5 font-normal text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
                </label>
              ))}
            </fieldset>
          ))}
        </div>
        <div role="status" className="mt-4 rounded-xl border border-indigo-100 p-4 text-sm">
          {result.message ? <p>{result.message}</p> : (
            <>
              <p className={`text-lg font-bold ${result.fits ? 'text-emerald-800' : 'text-amber-900'}`}>
                {result.fits ? 'Within the entered capacity' : 'More space needed'}
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <p>{balance(result.seatsLeft, 'seat')}</p>
                <p>{balance(result.spacesLeft, 'wheelchair space')}</p>
              </div>
            </>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
          <button type="button" onClick={() => setValues(example)}
            className="rounded-xl bg-indigo-700 px-4 py-2 text-white hover:bg-indigo-800">Load example</button>
          <button type="button" onClick={() => setValues(empty)}
            className="rounded-xl border border-slate-300 px-4 py-2 hover:bg-slate-50">Clear</button>
        </div>
      </div>
    </section>
  );
}
