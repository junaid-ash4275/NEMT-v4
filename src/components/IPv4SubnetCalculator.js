import { useId, useState } from 'react';

const SAMPLE = '192.168.1.75/26';
const IPV4_SIZE = 2 ** 32;
const numberFormat = new Intl.NumberFormat('en-US');

function formatAddress(value) {
  return [24, 16, 8, 0].map((shift) => Math.floor(value / 2 ** shift) % 256).join('.');
}

function calculateSubnet(input) {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/.exec(input.trim());
  if (!match) return null;

  const octets = match.slice(1, 5).map(Number);
  const prefix = Number(match[5]);
  if (octets.some((octet) => octet > 255) || prefix > 32) return null;

  const address = octets.reduce((total, octet) => total * 256 + octet, 0);
  const count = 2 ** (32 - prefix);
  const first = Math.floor(address / count) * count;
  const last = first + count - 1;
  const details = [
    ['Network CIDR', `${formatAddress(first)}/${prefix}`],
    ['Subnet mask', formatAddress(IPV4_SIZE - count)],
    ['First address', formatAddress(first)],
    ['Last address', formatAddress(last)],
    ['Total addresses', numberFormat.format(count)],
    ['Wildcard mask', formatAddress(count - 1)],
  ];

  if (prefix === 0) return { details, note: '/0 covers the entire IPv4 address space.' };
  if (prefix === 32) return { details, note: '/32 identifies one IP address.' };
  if (prefix === 31) return { details, note: '/31 allows both addresses as endpoints on a point-to-point link.' };

  // For conventional subnets, exclude the network and broadcast addresses.
  details.push(
    ['Conventional host range', `${formatAddress(first + 1)} – ${formatAddress(last - 1)}`],
    ['Conventional host count', numberFormat.format(count - 2)],
  );
  return { details, note: 'The host range excludes the network and broadcast addresses. Additional address restrictions may apply.' };
}

export default function IPv4SubnetCalculator() {
  const id = useId();
  const [input, setInput] = useState(SAMPLE);
  const result = calculateSubnet(input);

  return (
    <section aria-labelledby={`${id}-title`}
      className="m-5 rounded-2xl bg-gradient-to-br from-indigo-700 via-slate-700 to-blue-700 p-5 shadow-2xl sm:p-8">
      <div className="mx-auto max-w-3xl rounded-xl bg-white p-5 text-gray-800 shadow-xl sm:p-8">
        <header className="mb-5">
          <h2 id={`${id}-title`} className="text-3xl font-bold text-indigo-800">IPv4 Subnet Calculator</h2>
          <p className="mt-1 text-sm text-gray-600">Find the address range, subnet mask, and size of an IPv4 network.</p>
        </header>
        <label htmlFor={`${id}-cidr`} className="block text-sm font-semibold">IPv4 address and CIDR prefix</label>
        <p id={`${id}-help`} className="mt-1 text-sm text-gray-600">Enter a dotted-decimal address followed by a prefix from /0 to /32.</p>
        <input id={`${id}-cidr`} value={input} maxLength={25} spellCheck={false} autoComplete="off"
          aria-describedby={`${id}-help`} aria-invalid={Boolean(input.trim() && !result)}
          onChange={(event) => setInput(event.target.value)}
          className="mt-2 w-full rounded-lg border border-gray-300 bg-gray-50 p-3 font-mono text-gray-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
        <div className="mt-4" role="status">
          {result ? (
            <>
              <dl className="grid gap-3 sm:grid-cols-2">
                {result.details.map(([label, value]) => (
                  <div key={label} className="min-w-0 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
                    <dt className="text-sm font-semibold text-indigo-800">{label}</dt>
                    <dd className="mt-1 break-words font-mono text-lg font-bold text-indigo-950">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-sm text-gray-600">{result.note}</p>
            </>
          ) : (
            <p className="rounded-xl bg-indigo-50 p-4 text-sm text-indigo-900">
              {input.trim() ? 'Enter four octets from 0 to 255 and a prefix from 0 to 32.' : 'Enter an IPv4 address and prefix to calculate the network.'}
            </p>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setInput(SAMPLE)}
            className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800">Try example</button>
          <button type="button" onClick={() => setInput('')}
            className="rounded-lg border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-800 hover:bg-indigo-50">Clear</button>
        </div>
      </div>
    </section>
  );
}
