import { useId, useState } from 'react';

const initial = { appointment: '', drive: '', boarding: '10', early: '15' };
const example = { appointment: '00:30', drive: '35', boarding: '10', early: '15' };
const fields = [
  ['appointment', 'Appointment time'],
  ['drive', 'Drive to appointment (minutes)'],
  ['boarding', 'Boarding time (minutes)'],
  ['early', 'Arrive early (minutes)'],
];

function formatTime(minutes) {
  const daysBefore = -Math.floor(minutes / 1440);
  const clock = minutes + daysBefore * 1440;
  const hours = String(Math.floor(clock / 60)).padStart(2, '0');
  const remainder = String(clock % 60).padStart(2, '0');
  if (daysBefore === 0) return `${hours}:${remainder}`;
  const day = daysBefore === 1 ? 'previous day' : `${daysBefore} days earlier`;
  return `${hours}:${remainder} (${day})`;
}

function planPickup({ appointment, drive, boarding, early }) {
  const durations = [drive, boarding, early];
  if (!appointment || durations.includes('')) return { message: 'Enter the appointment time and all three durations.' };
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(appointment);
  if (!match) return { message: 'Enter a valid appointment time.' };
  if (durations.some((value) => !/^\d+$/.test(value) || Number(value) > 720)) {
    return { message: 'Use whole minutes from 0 to 720 for each duration.' };
  }

  const arrival = Number(match[1]) * 60 + Number(match[2]) - Number(early);
  const departure = arrival - Number(drive);
  return {
    times: [
      ['Start boarding', departure - Number(boarding)],
      ['Depart pickup', departure],
      ['Arrive at destination', arrival],
    ],
  };
}

export default function AppointmentPickupPlanner() {
  const title = useId();
  const [values, setValues] = useState(initial);
  const result = planPickup(values);

  return (
    <section aria-labelledby={title} className="bg-gradient-to-br from-sky-50 via-white to-indigo-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-3xl border border-sky-100 bg-white p-5 text-slate-800 shadow-sm sm:p-8">
        <h2 id={title} className="text-3xl font-bold text-sky-900">Appointment Pickup Planner</h2>
        <p className="mt-1 text-sm text-slate-600">Work backward from the appointment to plan boarding, travel, and early arrival. Use the same local time zone throughout.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {fields.map(([key, label]) => (
            <label key={key} className="block min-w-0 text-sm font-semibold">
              {label}
              <input {...(key === 'appointment' ? { type: 'time' } : { type: 'number', min: 0, max: 720, step: 1 })}
                value={values[key]} onChange={(event) => {
                  const value = event.target.value;
                  setValues((previous) => ({ ...previous, [key]: value }));
                }}
                className="mt-1 block w-full min-w-0 rounded-lg border border-sky-200 bg-white p-2.5 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600" />
            </label>
          ))}
        </div>
        <div role="status" className="mt-5 rounded-xl border border-sky-100 bg-sky-50 p-4 text-sky-950">
          {result.message ? <p className="text-sm">{result.message}</p> : (
            <dl className="grid gap-4 sm:grid-cols-3">
              {result.times.map(([label, minutes]) => (
                <div key={label}>
                  <dt className="text-sm font-semibold text-sky-800">{label}</dt>
                  <dd className="mt-1 text-xl font-bold tabular-nums">{formatTime(minutes)}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
          <button type="button" onClick={() => setValues(example)}
            className="rounded-xl bg-sky-700 px-4 py-2 text-white hover:bg-sky-800">Try midnight example</button>
          <button type="button" onClick={() => setValues(initial)}
            className="rounded-xl border border-slate-300 px-4 py-2 hover:bg-slate-50">Reset planner</button>
        </div>
      </div>
    </section>
  );
}
