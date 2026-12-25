import { useId, useState } from 'react';

const fields = [
  ['passenger', 'Passenger miles'],
  ['empty', 'Empty miles'],
  ['vehicle', 'Vehicle cost per mile ($)'],
  ['hours', 'Paid driver hours'],
  ['rate', 'Driver cost per hour ($)'],
  ['fees', 'Tolls and other fees ($)'],
  ['payment', 'Expected payment ($, optional)'],
];
const initial = { passenger: '', empty: '0', vehicle: '', hours: '', rate: '', fees: '0', payment: '' };
const demo = { passenger: '24', empty: '6', vehicle: '0.8', hours: '1.5', rate: '20', fees: '6', payment: '75' };
const fieldClass = 'mt-1 w-full rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-200';
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function estimateTrip(values) {
  const required = fields.filter(([key]) => key !== 'payment');
  if (required.some(([key]) => values[key].trim() === '')) {
    return { message: 'Enter mileage, driver time, and costs. Use zero where a cost does not apply.' };
  }
  const amounts = Object.fromEntries(fields.map(([key]) => [key, Number(values[key])]));
  if (Object.values(amounts).some((amount) => !Number.isFinite(amount) || amount < 0 || amount > 1e6)) {
    return { message: 'Enter amounts from 0 to 1,000,000.' };
  }
  const miles = amounts.passenger + amounts.empty;
  const vehicle = Math.round(miles * amounts.vehicle * 100);
  const labor = Math.round(amounts.hours * amounts.rate * 100);
  const fees = Math.round(amounts.fees * 100);
  const total = vehicle + labor + fees;
  const difference = values.payment.trim() === '' ? null : Math.round(amounts.payment * 100) - total;
  return { vehicle, labor, fees, total, difference };
}

export default function TripCostEstimate() {
  const title = useId();
  const [values, setValues] = useState(initial);
  const result = estimateTrip(values);
  const currency = (cents) => dollars.format(cents / 100);
  return (
    <section aria-labelledby={title}
      className="m-5 rounded-2xl bg-gradient-to-br from-teal-700 via-emerald-600 to-teal-800 p-5 shadow-2xl sm:p-8">
      <div className="mx-auto max-w-3xl rounded-xl bg-white p-5 text-gray-800 shadow-xl sm:p-8">
        <header className="mb-5">
          <h2 id={title} className="text-3xl font-bold text-teal-800">Trip Cost Estimate</h2>
          <p className="mt-1 text-sm text-gray-600">Estimate what a trip costs to run before accepting a quoted payment.</p>
        </header>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(([key, label]) => (
            <label key={key} className="block min-w-0 text-sm font-semibold">
              {label}
              <input className={fieldClass} type="number" min="0" max="1000000" step="any" inputMode="decimal"
                value={values[key]} onChange={(event) => {
                  const value = event.target.value;
                  setValues((previous) => ({ ...previous, [key]: value }));
                }} />
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-gray-600">Include driving to pickup and returning empty. Use a vehicle rate that excludes driver pay and separately entered fees.</p>
        <div role="status" className="mt-5 break-words rounded-xl border border-teal-100 bg-teal-50 p-4 text-teal-950">
          {result.message ? <p className="text-sm">{result.message}</p> : (
            <>
              <p className="text-sm font-semibold">Estimated break-even</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{currency(result.total)}</p>
              <p className="mt-1 text-sm">Vehicle {currency(result.vehicle)} · Driver {currency(result.labor)} · Fees {currency(result.fees)}</p>
              {result.difference !== null && (
                <p className="mt-2 text-sm font-semibold">
                  {result.difference === 0 ? 'Payment matches estimated cost.' :
                    `${currency(Math.abs(result.difference))} ${result.difference < 0 ? 'below' : 'above'} estimated cost.`}
                </p>
              )}
            </>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setValues(demo)}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800">Try example</button>
          <button type="button" onClick={() => setValues(initial)}
            className="rounded-lg border border-teal-200 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50">Clear</button>
        </div>
      </div>
    </section>
  );
}
