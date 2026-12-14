import React, { useState } from 'react';

const SAMPLE = '1:20\n42:15\n1:03:05';

export function parseDuration(value) {
  const match = /^(?:(\d{1,6}):([0-5]\d)|([0-5]?\d)):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1] || 0) * 3600 + Number(match[2] || match[3]) * 60 + Number(match[4]);
}

export function formatDuration(total) {
  return [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}

export default function DurationDesk() {
  const [input, setInput] = useState(SAMPLE);
  const entries = input.split(/\r?\n/).flatMap((line, index) =>
    line.trim() ? [{ line: index + 1, seconds: parseDuration(line) }] : []
  );
  const errors = entries.filter(({ seconds }) => seconds === null);
  const total = entries.reduce((sum, { seconds }) => sum + (seconds ?? 0), 0);

  return (
    <section aria-labelledby="duration-desk-title"
      className="m-5 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 p-5 shadow-2xl sm:p-8">
      <div className="mx-auto max-w-3xl rounded-xl bg-white p-5 text-gray-800 shadow-xl sm:p-8">
        <header className="mb-6">
          <h2 id="duration-desk-title" className="text-3xl font-bold text-indigo-700">Duration Desk</h2>
          <p className="mt-1 text-sm text-gray-600">Add up clips, sessions, or time entries without converting them by hand.</p>
        </header>
        <div className="grid gap-5 sm:grid-cols-[3fr_2fr]">
          <div>
            <label htmlFor="duration-desk-input" className="block font-semibold">Durations</label>
            <p id="duration-desk-help" className="mb-2 text-sm text-gray-600">One per line: M:SS or H:MM:SS.</p>
            <textarea id="duration-desk-input" rows={6} maxLength={20000} spellCheck={false}
              aria-describedby={errors.length ? 'duration-desk-help duration-desk-errors' : 'duration-desk-help'}
              aria-invalid={errors.length > 0}
              value={input} onChange={(event) => setInput(event.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-gray-50 p-3 font-mono focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => setInput(SAMPLE)} className="rounded-lg bg-indigo-100 px-3 py-2 text-sm font-semibold text-indigo-800 hover:bg-indigo-200">Load example</button>
              <button type="button" onClick={() => setInput('')} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold hover:bg-gray-100">Clear durations</button>
            </div>
          </div>
          <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-5" aria-live="polite">
            <p className="text-sm font-semibold text-indigo-800">Total duration</p>
            <p className="my-2 break-all font-mono text-3xl font-bold tabular-nums text-indigo-950">{errors.length ? '—' : formatDuration(total)}</p>
            <p className="text-sm text-gray-700">{entries.length - errors.length} valid {entries.length - errors.length === 1 ? 'entry' : 'entries'}</p>
            {errors.length > 0 && <p id="duration-desk-errors" className="mt-3 text-sm font-medium text-red-800">
              Check {errors.length === 1 ? 'line' : 'lines'} {errors.slice(0, 5).map(({ line }) => line).join(', ')}{errors.length > 5 ? ` and ${errors.length - 5} more` : ''}. Minutes and seconds must be under 60.
            </p>}
          </div>
        </div>
      </div>
    </section>
  );
}
