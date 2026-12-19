import React, { useId, useState } from 'react';

const SAMPLE = {
  area: '02108, 02109, 02110',
  stops: '02108-1234\n02116\n02109\n2108',
};

const zip5 = (value) => /^(\d{5})(?:-\d{4})?$/.exec(value)?.[1];
const splitZips = (value) => value.split(/[\s,;]+/).filter(Boolean);
const field = 'mt-1 w-full rounded-lg border border-gray-300 bg-gray-50 p-3 font-mono focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-200';

export default function ServiceZipCheck() {
  const id = useId();
  const [area, setArea] = useState('');
  const [stops, setStops] = useState('');
  const areaEntries = splitZips(area);
  const invalidArea = areaEntries.filter((entry) => !zip5(entry));
  const covered = new Set(areaEntries.map(zip5).filter(Boolean));
  const groups = { covered: [], outside: [], invalid: [] };

  if (covered.size && !invalidArea.length) {
    for (const entry of splitZips(stops)) {
      const zip = zip5(entry);
      const group = !zip ? 'invalid' : covered.has(zip) ? 'covered' : 'outside';
      groups[group].push(entry);
    }
  }

  return (
    <section aria-labelledby={id + '-title'} className="m-5 rounded-2xl bg-gradient-to-br from-teal-600 via-emerald-600 to-cyan-700 p-5 shadow-2xl sm:p-8">
      <div className="mx-auto max-w-3xl rounded-xl bg-white p-5 text-gray-800 shadow-xl sm:p-8">
        <h2 id={id + '-title'} className="text-3xl font-bold text-teal-800">Service ZIP Check</h2>
        <p className="mt-1 text-sm text-gray-600">Screen pickup and drop-off ZIPs against your own coverage list before assigning a trip.</p>
        <p id={id + '-help'} className="mt-2 text-sm text-gray-600">Enter U.S. ZIPs separated by commas, spaces, or new lines. ZIP+4 uses its first five digits. This checks your list, not addresses or trip eligibility.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block font-semibold">Service-area ZIPs
            <textarea rows={4} maxLength={12000} spellCheck={false} aria-describedby={id + '-help'} aria-invalid={invalidArea.length > 0}
              value={area} onChange={(event) => setArea(event.target.value)} className={field} />
          </label>
          <label className="block font-semibold">Trip ZIPs
            <textarea rows={4} maxLength={12000} spellCheck={false} aria-describedby={id + '-help'}
              value={stops} onChange={(event) => setStops(event.target.value)} className={field} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => { setArea(SAMPLE.area); setStops(SAMPLE.stops); }}
            className="rounded-lg bg-teal-100 px-3 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-200">Load ZIP example</button>
          <button type="button" onClick={() => { setArea(''); setStops(''); }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold hover:bg-gray-100">Clear ZIPs</button>
        </div>
        <div className="mt-5" role="status">
          {invalidArea.length ? (
            <p className="break-all font-semibold text-red-800">Fix service-area ZIPs before checking trips: {invalidArea.slice(0, 5).join(', ')}{invalidArea.length > 5 ? ' and ' + (invalidArea.length - 5) + ' more.' : '.'}</p>
          ) : !covered.size || !splitZips(stops).length ? (
            <p className="text-sm text-gray-600">Add both lists to check coverage.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ['In service area', groups.covered, 'bg-emerald-50 text-emerald-900'],
                ['Outside service area', groups.outside, 'bg-amber-50 text-amber-950'],
                ['Invalid trip ZIPs', groups.invalid, 'bg-red-50 text-red-900'],
              ].map(([title, entries, style]) => (
                <div key={title} className={'min-w-0 rounded-xl p-3 ' + style}>
                  <h3 className="font-semibold">{title}: {entries.length}</h3>
                  {entries.length > 0 && <p className="mt-1 max-h-24 overflow-y-auto break-all font-mono text-sm">{entries.join(', ')}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
