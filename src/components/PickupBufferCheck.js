import { useId, useState } from 'react';

const empty = { end: '', pickup: '', travel: '', buffer: '10', day: '0' };
const example = { end: '23:40', pickup: '00:25', travel: '30', buffer: '10', day: '1' };
const fieldClass = 'mt-1 block w-full min-w-0 rounded-lg border border-sky-200 bg-white p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600';

function clock(value) {
  const parts = /^([01][0-9]|2[0-3]):([0-5][0-9])$/.exec(value);
  return parts ? Number(parts[1]) * 60 + Number(parts[2]) : null;
}

function duration(value) {
  return /^[0-9]+$/.test(value) && Number(value) <= 720 ? Number(value) : null;
}

function displayClock(minutes) {
  const day = Math.floor(minutes / 1440);
  const hour = String(Math.floor(minutes / 60) % 24).padStart(2, '0');
  const minute = String(minutes % 60).padStart(2, '0');
  return hour + ':' + minute + (day ? ' (next day)' : ' (same day)');
}

function getResult({ end, pickup, travel, buffer, day }) {
  if (!end || !pickup || travel === '' || buffer === '') {
    return { message: 'Enter both times, travel time, and buffer to check the gap.' };
  }
  const endTime = clock(end);
  const pickupTime = clock(pickup);
  const travelMinutes = duration(travel);
  const bufferMinutes = duration(buffer);
  if (endTime === null || pickupTime === null) {
    return { message: 'Enter valid times.' };
  }
  if (travelMinutes === null || bufferMinutes === null) {
    return { message: 'Travel and buffer must be whole minutes from 0 to 720.' };
  }
  const scheduled = pickupTime + Number(day) * 1440;
  if (scheduled < endTime) {
    return { message: 'Pickup is before the previous trip ends. Select Next day if it crosses midnight.' };
  }
  const ready = endTime + travelMinutes + bufferMinutes;
  const gap = scheduled - ready;
  const message = gap === 0 ? 'Fits exactly, with no extra time.'
    : Math.abs(gap) + (Math.abs(gap) === 1 ? ' minute' : ' minutes') + (gap > 0 ? ' to spare.' : ' short.');
  return { message, ready: displayClock(ready), short: gap < 0 };
}

export default function PickupBufferCheck() {
  const title = useId();
  const [values, setValues] = useState(empty);
  const result = getResult(values);
  const change = (name) => (event) => setValues({ ...values, [name]: event.target.value });

  return (
    <section aria-labelledby={title} className="mx-auto max-w-3xl px-4 pt-8">
      <div className="rounded-2xl border border-sky-100 bg-white p-5 text-gray-800 shadow-sm sm:p-6">
        <h2 id={title} className="text-2xl font-bold text-sky-900">Pickup Buffer Check</h2>
        <p className="mb-4 mt-1 text-sm text-gray-600">See whether a driver has enough time between trips. Use the same local time zone for both trips.</p>
        <div className="grid gap-3 rounded-xl border border-sky-100 bg-sky-50 p-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Previous trip ends
            <input className={fieldClass} type="time" value={values.end} onChange={change('end')} />
          </label>
          <label className="block text-sm font-semibold">
            Scheduled pickup
            <input className={fieldClass} type="time" value={values.pickup} onChange={change('pickup')} />
          </label>
          <label className="block text-sm font-semibold">
            Drive to pickup (minutes)
            <input className={fieldClass} type="number" min="0" max="720" step="1" value={values.travel} onChange={change('travel')} />
          </label>
          <label className="block text-sm font-semibold">
            Extra buffer (minutes)
            <input className={fieldClass} type="number" min="0" max="720" step="1" value={values.buffer} onChange={change('buffer')} />
          </label>
          <label className="block text-sm font-semibold">
            Pickup day
            <select className={fieldClass} value={values.day} onChange={change('day')}>
              <option value="0">Same day</option>
              <option value="1">Next day</option>
            </select>
          </label>
        </div>
        <div className="mt-4 rounded-xl border border-sky-100 p-4" role="status">
          <p className={'font-semibold ' + (result.short ? 'text-red-800' : 'text-sky-900')}>{result.message}</p>
          {result.ready && <p className="mt-1 text-sm text-gray-700">Earliest pickup with buffer: {result.ready}</p>}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="rounded-lg bg-sky-100 px-3 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-200" type="button" onClick={() => setValues(example)}>Try midnight example</button>
          <button className="rounded-lg border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-50" type="button" onClick={() => setValues(empty)}>Reset pickup check</button>
        </div>
      </div>
    </section>
  );
}
