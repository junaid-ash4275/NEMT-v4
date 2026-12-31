import { useId, useMemo, useState } from 'react';

const example = 'TR-0042\nTR-0043\nTR-0042\nTR-0045\nTR-0043\nTR-0042';

function checkTrips(input, ignoreCase) {
  const trips = new Map();
  let total = 0;
  input.split(/\r\n?|\n/).forEach((line, index) => {
    const id = line.trim();
    if (!id) return;
    const key = ignoreCase ? id.toLowerCase() : id;
    if (!trips.has(key)) trips.set(key, { id, lines: [] });
    trips.get(key).lines.push(index + 1);
    total += 1;
  });
  const duplicates = [...trips.values()].filter((trip) => trip.lines.length > 1);
  return { total, unique: trips.size, duplicates };
}

export default function DuplicateTripCheck() {
  const title = useId();
  const [input, setInput] = useState('');
  const [ignoreCase, setIgnoreCase] = useState(false);
  const { total, unique, duplicates } = useMemo(() => checkTrips(input, ignoreCase), [input, ignoreCase]);

  return (
    <section aria-labelledby={title} className="bg-gradient-to-br from-indigo-50 via-white to-sky-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-3xl border border-indigo-100 bg-white p-5 text-slate-800 shadow-sm sm:p-8">
        <h2 id={title} className="text-3xl font-bold text-indigo-900">Duplicate Trip ID Check</h2>
        <p className="mt-1 text-sm text-slate-600">Paste one trip ID per line to locate repeated entries. Blank lines and surrounding spaces are ignored.</p>
        <label className="mt-5 block text-sm font-semibold">
          Trip IDs
          <textarea value={input} rows={6} spellCheck={false} autoCapitalize="off" autoComplete="off"
            onChange={(event) => setInput(event.target.value)}
            className="mt-1 block w-full rounded-xl border border-slate-300 bg-white p-3 font-mono font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </label>
        <label className="mt-3 flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={ignoreCase} className="accent-indigo-700"
            onChange={(event) => setIgnoreCase(event.target.checked)} />
          Ignore case
        </label>
        <div role="status" className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-950">
          {total === 0 ? 'Enter trip IDs to check for repeats.' : (
            <div className="flex flex-wrap gap-x-5 gap-y-2 font-semibold tabular-nums">
              <span>Entries: {total}</span>
              <span>Distinct IDs: {unique}</span>
              <span>{duplicates.length ? `Extra entries: ${total - unique}` : 'No repeated IDs found.'}</span>
            </div>
          )}
        </div>
        {duplicates.length > 0 && (
          <div className="mt-4 max-h-64 overflow-auto rounded-xl border border-slate-200">
            <table className="w-full table-fixed text-left text-sm">
              <caption className="sr-only">Repeated trip IDs and their original line numbers</caption>
              <thead className="sticky top-0 bg-slate-100 text-slate-700">
                <tr>
                  <th scope="col" className="w-2/5 p-3">Trip ID</th>
                  <th scope="col" className="w-20 p-3">Count</th>
                  <th scope="col" className="p-3">Lines</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {duplicates.map(({ id, lines }) => (
                  <tr key={id}>
                    <th scope="row" className="break-all p-3 font-mono text-indigo-900">{id}</th>
                    <td className="p-3 tabular-nums">{lines.length}</td>
                    <td className="break-words p-3 tabular-nums">{lines.join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
          <button type="button" onClick={() => setInput(example)}
            className="rounded-xl bg-indigo-700 px-4 py-2 text-white hover:bg-indigo-800">Load example IDs</button>
          <button type="button" onClick={() => { setInput(''); setIgnoreCase(false); }}
            className="rounded-xl border border-slate-300 px-4 py-2 hover:bg-slate-50">Clear trip IDs</button>
        </div>
      </div>
    </section>
  );
}
