import { useId, useState } from 'react';

const SYSTEMS = {
  metric: { label: 'Metric', fuel: 'L', distance: 'km', economy: 'L/100 km', range: (fuel, economy) => fuel / economy * 100 },
  us: { label: 'US', fuel: 'US gal', distance: 'mi', economy: 'mpg (US)', range: (fuel, economy) => fuel * economy },
};
const initial = { system: 'metric', capacity: '', level: '50', reserve: '10', economy: '' };
const fieldClass = 'mt-1 w-full rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-200';
const format = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

function estimateRange({ system, capacity, level, reserve, economy }) {
  if ([capacity, level, reserve, economy].some((value) => value === '')) {
    return { message: 'Enter all four values to estimate your range.' };
  }

  const tank = Number(capacity);
  const current = Number(level);
  const reserved = Number(reserve);
  const efficiency = Number(economy);
  if (![tank, current, reserved, efficiency].every(Number.isFinite) || tank <= 0 || efficiency <= 0) {
    return { message: 'Tank capacity and fuel economy must be positive numbers.' };
  }
  if (current < 0 || current > 100 || reserved < 0 || reserved > 100) {
    return { message: 'Fuel level and reserve must be between 0 and 100%.' };
  }

  const usableFuel = tank * (Math.max(0, current - reserved) / 100);
  const range = SYSTEMS[system].range(usableFuel, efficiency);
  if (!Number.isFinite(range)) return { message: 'The range is too large to display.' };

  return { usableFuel, range, atReserve: current <= reserved };
}

export default function FuelRangePlanner() {
  const title = useId();
  const [values, setValues] = useState(initial);
  const units = SYSTEMS[values.system];
  const result = estimateRange(values);
  const fields = [
    { key: 'capacity', label: `Tank capacity (${units.fuel})`, min: 0 },
    { key: 'economy', label: `Fuel economy (${units.economy})`, min: 0 },
    { key: 'level', label: 'Fuel level (%)', min: 0, max: 100 },
    { key: 'reserve', label: 'Reserve (%)', min: 0, max: 100 },
  ];

  return (
    <section aria-labelledby={title}
      className="m-5 rounded-2xl bg-gradient-to-br from-sky-700 via-cyan-600 to-blue-700 p-5 shadow-2xl sm:p-8">
      <div className="mx-auto max-w-3xl rounded-xl bg-white p-5 text-gray-800 shadow-xl sm:p-8">
        <header className="mb-5">
          <h2 id={title} className="text-3xl font-bold text-sky-800">Fuel Range Planner</h2>
          <p className="mt-1 text-sm text-gray-600">Estimate how far a vehicle can travel before reaching a chosen fuel reserve.</p>
        </header>
        <label className="block max-w-xs text-sm font-semibold">
          Measurement system
          <select className={fieldClass} value={values.system} onChange={(event) => {
            const system = event.target.value;
            setValues((previous) => ({ ...previous, system, capacity: '', economy: '' }));
          }}>
            {Object.entries(SYSTEMS).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {fields.map(({ key, label, min, max }) => (
            <label key={key} className="block text-sm font-semibold">
              {label}
              <input className={fieldClass} type="number" min={min} max={max} step="any" value={values[key]}
                onChange={(event) => {
                  const value = event.target.value;
                  setValues((previous) => ({ ...previous, [key]: value }));
                }} />
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-gray-600">Fuel level and reserve are percentages of the full tank capacity.</p>
        <div role="status" className="mt-5 rounded-xl border border-sky-100 bg-sky-50 p-4 text-sky-950">
          {result.message ? <p className="text-sm">{result.message}</p> : (
            <>
              <p className="text-sm font-semibold">Estimated range above reserve</p>
              <p className="mt-1 break-words text-2xl font-bold tabular-nums">{format.format(result.range)} {units.distance}</p>
              <p className="mt-1 text-sm">{format.format(result.usableFuel)} {units.fuel} of fuel above reserve</p>
              {result.atReserve && <p className="mt-2 text-sm font-semibold text-amber-900">Fuel is at or below your chosen reserve.</p>}
              <p className="mt-2 text-sm text-gray-700">Actual range depends on driving conditions and fuel economy.</p>
            </>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setValues({ ...initial, capacity: '50', economy: '8', level: '60' })}
            className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800">Try example</button>
          <button type="button" onClick={() => setValues(initial)}
            className="rounded-lg border border-sky-200 px-4 py-2 text-sm font-semibold text-sky-800 hover:bg-sky-50">Clear</button>
        </div>
      </div>
    </section>
  );
}
