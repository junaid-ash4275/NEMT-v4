import { useId, useState } from 'react';

const labels = ['Trip start', 'Passenger pickup', 'Passenger drop-off', 'Trip end'];
const empty = ['', '', '', ''];
const example = ['12450.0', '12453.5', '12477.5', '12480.0'];
const miles = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

function calculateMileage(readings) {
  if (readings.some((reading) => reading === '')) {
    return { message: 'Enter all four readings to see the mileage breakdown.' };
  }
  if (readings.some((reading) => !/^(?:\d+(?:\.\d?)?|\.\d)$/.test(reading))) {
    return { message: 'Use nonnegative readings with up to one decimal place.' };
  }

  // Keep each leg in whole tenths of a mile until display.
  const tenths = readings.map((reading) => Math.round(Number(reading) * 10));
  if (!tenths.every(Number.isSafeInteger)) return { message: 'The odometer reading is too large.' };
  const reversed = tenths.findIndex((value, index) => index > 0 && value < tenths[index - 1]);
  if (reversed !== -1) {
    return { message: `${labels[reversed]} must be at least as high as the previous reading.` };
  }

  const [start, pickup, dropoff, end] = tenths;
  const passenger = dropoff - pickup;
  const total = end - start;
  return {
    'Passenger miles': passenger,
    'Empty miles': total - passenger,
    'Total miles': total,
  };
}

export default function TripMileage() {
  const title = useId();
  const [readings, setReadings] = useState(empty);
  const result = calculateMileage(readings);

  function updateReading(index, value) {
    setReadings((previous) => previous.map((reading, position) => position === index ? value : reading));
  }

  return (
    <section aria-labelledby={title} className="bg-gradient-to-br from-cyan-50 via-white to-teal-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-3xl border border-teal-100 bg-white p-5 text-slate-800 shadow-sm sm:p-8">
        <h2 id={title} className="text-3xl font-bold text-teal-900">Trip Mileage</h2>
        <p className="mt-1 text-sm text-slate-600">Enter odometer readings in miles for one passenger trip. Empty miles include the drive to pickup and the drive after drop-off.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {labels.map((label, index) => (
            <label key={label} className="block min-w-0 text-sm font-semibold">
              {label}
              <input type="number" min="0" step="0.1" inputMode="decimal" value={readings[index]}
                onChange={(event) => updateReading(index, event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 font-mono font-normal text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-200" />
            </label>
          ))}
        </div>
        <div role="status" className="mt-5 rounded-xl border border-teal-100 bg-teal-50 p-4 text-teal-950">
          {result.message ? <p className="text-sm">{result.message}</p> : (
            <dl className="grid gap-3 sm:grid-cols-3">
              {Object.entries(result).map(([label, distance]) => (
                <div key={label}>
                  <dt className="text-sm font-semibold text-teal-800">{label}</dt>
                  <dd className="mt-1 break-words text-2xl font-bold tabular-nums">{miles.format(distance / 10)} mi</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <button type="button" onClick={() => setReadings(example)}
            className="rounded-xl bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800">Load trip example</button>
          <button type="button" onClick={() => setReadings(empty)}
            className="rounded-xl border border-slate-300 px-4 py-2 font-semibold hover:bg-slate-50">Clear readings</button>
        </div>
      </div>
    </section>
  );
}
