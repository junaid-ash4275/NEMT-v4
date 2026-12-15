import React, { useId, useState } from 'react';

const MODES = {
  amount: {
    label: 'Percentage of a value',
    fields: ['Percentage (%)', 'Value'],
    calculate: (percent, value) => (percent / 100) * value,
    suffix: '',
  },
  share: {
    label: 'Part of a whole',
    fields: ['Part', 'Whole'],
    zeroError: 'The whole must be nonzero.',
    calculate: (part, whole) => (part / whole) * 100,
    suffix: '%',
  },
  change: {
    label: 'Percentage change',
    fields: ['New value', 'Original value'],
    zeroError: 'The original value must be nonzero.',
    calculate: (next, original) => ((next - original) / Math.abs(original)) * 100,
    suffix: '%',
  },
};

const numberFormat = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 10 });
const scientificFormat = new Intl.NumberFormat(undefined, {
  notation: 'scientific',
  maximumSignificantDigits: 10,
});
const fieldClass = 'mt-1 w-full rounded-lg border border-gray-300 bg-gray-50 p-3 text-gray-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-200';

export default function PercentageCalculator() {
  const id = useId();
  const [mode, setMode] = useState('amount');
  const [values, setValues] = useState(['', '']);
  const { fields, zeroError, calculate, suffix } = MODES[mode];
  let result = 'Enter both values.';

  if (values.every((value) => value !== '')) {
    const [first, second] = values.map(Number);
    const amount = calculate(first, second);

    if (zeroError && second === 0) {
      result = zeroError;
    } else if (![first, second, amount].every(Number.isFinite)) {
      result = 'Use smaller values to calculate a result.';
    } else {
      const magnitude = Math.abs(amount);
      const formatter = magnitude >= 1e10 || (magnitude > 0 && magnitude < 1e-6)
        ? scientificFormat
        : numberFormat;
      result = `${formatter.format(amount || 0)}${suffix}`;
    }
  }

  return (
    <section aria-labelledby={`${id}-title`}
      className="m-5 rounded-2xl bg-gradient-to-br from-teal-700 via-teal-600 to-cyan-700 p-5 shadow-2xl sm:p-8">
      <div className="mx-auto max-w-3xl rounded-xl bg-white p-5 text-gray-800 shadow-xl sm:p-8">
        <header className="mb-6">
          <h2 id={`${id}-title`} className="text-3xl font-bold text-teal-800">Percentage Calculator</h2>
          <p className="mt-1 text-sm text-gray-600">Work out discounts, proportions, and changes between two values.</p>
        </header>
        <label className="block text-sm font-semibold">
          Calculation
          <select className={fieldClass} value={mode} onChange={(event) => {
            setMode(event.target.value);
            setValues(['', '']);
          }}>
            {Object.entries(MODES).map(([key, { label }]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </label>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {fields.map((label, index) => (
            <label className="block text-sm font-semibold" key={label}>
              {label}
              <input type="number" step="any" value={values[index]} className={fieldClass}
                onChange={(event) => {
                  const value = event.target.value;
                  setValues((previous) => previous.map((entry, position) => position === index ? value : entry));
                }} />
            </label>
          ))}
        </div>
        {mode === 'change' && (
          <p className="mt-3 text-sm text-gray-600">Change is measured relative to the absolute size of the original value.</p>
        )}
        <div className="mt-5 rounded-xl border border-teal-100 bg-teal-50 p-4">
          <p id={`${id}-result`} className="text-sm font-semibold text-teal-800">Result</p>
          <output aria-labelledby={`${id}-result`} className="mt-1 block break-words text-xl font-bold tabular-nums text-teal-950">
            {result}
          </output>
        </div>
      </div>
    </section>
  );
}
