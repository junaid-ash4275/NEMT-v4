import React, { useId, useState } from 'react';

const SIZE_UNITS = { kB: 1e3, KiB: 2 ** 10, MB: 1e6, MiB: 2 ** 20, GB: 1e9, GiB: 2 ** 30, TB: 1e12, TiB: 2 ** 40 };
const SPEED_UNITS = { kbps: 1e3, Mbps: 1e6, Gbps: 1e9, 'MB/s': 8e6 };
const TIME_UNITS = [['d', 86400], ['h', 3600], ['min', 60], ['s', 1]];
const fieldClass = 'w-full rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-200';

function estimateTransfer(size, sizeUnit, speed, speedUnit) {
  if (size === '' || speed === '') return 'Enter a file size and transfer speed.';
  const sizeValue = Number(size);
  const speedValue = Number(speed);
  if (![sizeValue, speedValue].every((value) => Number.isFinite(value) && value > 0)) {
    return 'Use positive values for file size and transfer speed.';
  }

  const seconds = (sizeValue / speedValue) * (SIZE_UNITS[sizeUnit] * 8 / SPEED_UNITS[speedUnit]);
  let remaining = Math.round(seconds);
  if (!Number.isSafeInteger(remaining)) return 'This estimate is too large to display.';
  if (seconds < 1) return 'Less than 1 second';

  const parts = [];
  for (const [label, unitSeconds] of TIME_UNITS) {
    const value = Math.floor(remaining / unitSeconds);
    if (value > 0) parts.push(`${value} ${label}`);
    remaining %= unitSeconds;
  }
  return parts.join(' ');
}

export default function TransferTime() {
  const id = useId();
  const [size, setSize] = useState('5');
  const [sizeUnit, setSizeUnit] = useState('GB');
  const [speed, setSpeed] = useState('100');
  const [speedUnit, setSpeedUnit] = useState('Mbps');

  return (
    <section aria-labelledby={`${id}-title`}
      className="m-5 rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 p-5 shadow-2xl sm:p-8">
      <div className="mx-auto max-w-3xl rounded-xl bg-white p-5 text-gray-800 shadow-xl sm:p-8">
        <header className="mb-5">
          <h2 id={`${id}-title`} className="text-3xl font-bold text-blue-800">Transfer Time Estimator</h2>
          <p className="mt-1 text-sm text-gray-600">Estimate how long a file will take to upload or download.</p>
        </header>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-size`} className="block text-sm font-semibold">File size</label>
            <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <input id={`${id}-size`} type="number" step="any" min="0" className={fieldClass}
                value={size} onChange={(event) => setSize(event.target.value)} />
              <select aria-label="File size unit" className={fieldClass}
                value={sizeUnit} onChange={(event) => setSizeUnit(event.target.value)}>
                {Object.keys(SIZE_UNITS).map((unit) => <option key={unit}>{unit}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor={`${id}-speed`} className="block text-sm font-semibold">Transfer speed</label>
            <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <input id={`${id}-speed`} type="number" step="any" min="0" className={fieldClass}
                value={speed} onChange={(event) => setSpeed(event.target.value)} />
              <select aria-label="Transfer speed unit" className={fieldClass}
                value={speedUnit} onChange={(event) => setSpeedUnit(event.target.value)}>
                {Object.keys(SPEED_UNITS).map((unit) => <option key={unit}>{unit}</option>)}
              </select>
            </div>
          </div>
        </div>
        <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4">
          <p id={`${id}-result`} className="text-sm font-semibold text-blue-900">Estimated time</p>
          <output aria-labelledby={`${id}-result`} className="mt-1 block break-words text-xl font-bold tabular-nums text-blue-950">
            {estimateTransfer(size, sizeUnit, speed, speedUnit)}
          </output>
          <p className="mt-2 text-sm text-gray-600">Connection overhead and changes in speed can increase the actual time.</p>
        </div>
      </div>
    </section>
  );
}
