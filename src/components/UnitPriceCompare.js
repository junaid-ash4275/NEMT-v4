import React, { useId, useState } from 'react';

const CATEGORIES = {
  count: { label: 'Count', units: { item: 1 } },
  weight: { label: 'Weight', units: { kg: 1, g: 0.001, lb: 0.45359237, oz: 0.028349523125 } },
  volume: { label: 'Volume', units: { L: 1, mL: 0.001 } },
};

const PACKAGES = ['Package A', 'Package B'];
const fieldClass = 'mt-1 w-full rounded-lg border border-gray-300 bg-white p-2.5 text-gray-900 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-200';
const formatPrice = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 8 });

function emptyPackage(unit) {
  return { price: '', quantity: '', unit };
}

function unitPrice({ price, quantity, unit }, units, wholeItems) {
  if (price === '' || quantity === '') return null;
  const cost = Number(price);
  const size = Number(quantity);
  if (cost < 0 || size <= 0 || (wholeItems && !Number.isSafeInteger(size))) return null;

  const rate = cost / (size * units[unit]);
  return Number.isFinite(rate) ? rate : null;
}

export default function UnitPriceCompare() {
  const id = useId();
  const [category, setCategory] = useState('count');
  const [packages, setPackages] = useState(() => PACKAGES.map(() => emptyPackage('item')));
  const { units } = CATEGORIES[category];
  const unitNames = Object.keys(units);
  const baseUnit = unitNames[0];
  const wholeItems = category === 'count';
  const [first, second] = packages.map((pack) => unitPrice(pack, units, wholeItems));

  let result = `Enter a nonnegative price and a positive ${wholeItems ? 'whole item count' : 'quantity'} for each package.`;
  if (first !== null && second !== null) {
    const tolerance = Number.EPSILON * 4 * Math.max(first, second);
    if (Math.abs(first - second) <= tolerance) {
      result = 'Both packages have the same unit price.';
    } else {
      const cheaper = first < second ? PACKAGES[0] : PACKAGES[1];
      result = `${cheaper} costs less per ${baseUnit}.`;
    }
  }

  function updatePackage(index, field, value) {
    setPackages((previous) => previous.map((pack, position) => (
      index === position ? { ...pack, [field]: value } : pack
    )));
  }

  return (
    <section aria-labelledby={`${id}-title`}
      className="m-5 rounded-2xl bg-gradient-to-br from-violet-700 via-purple-600 to-fuchsia-700 p-5 shadow-2xl sm:p-8">
      <div className="mx-auto max-w-3xl rounded-xl bg-white p-5 text-gray-800 shadow-xl sm:p-8">
        <header className="mb-5">
          <h2 id={`${id}-title`} className="text-3xl font-bold text-violet-800">Unit Price Compare</h2>
          <p className="mt-1 text-sm text-gray-600">Compare package sizes using prices in the same currency.</p>
        </header>
        <label className="block max-w-xs text-sm font-semibold">
          Compare by
          <select value={category} className={fieldClass} onChange={(event) => {
            const nextCategory = event.target.value;
            const nextUnit = Object.keys(CATEGORIES[nextCategory].units)[0];
            setCategory(nextCategory);
            setPackages((previous) => previous.map(({ price }) => ({ ...emptyPackage(nextUnit), price })));
          }}>
            {Object.entries(CATEGORIES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {packages.map(({ price, quantity, unit }, index) => (
            <fieldset key={PACKAGES[index]} className="min-w-0 rounded-xl border border-violet-100 bg-violet-50 p-4">
              <legend className="px-1 font-semibold text-violet-900">{PACKAGES[index]}</legend>
              <div className="grid gap-3">
                <label className="block text-sm font-semibold">
                  Package price
                  <input className={fieldClass} type="number" min="0" step="any" value={price}
                    onChange={(event) => updatePackage(index, 'price', event.target.value)} />
                </label>
                <label className="block text-sm font-semibold">
                  {wholeItems ? 'Item count' : 'Quantity'}
                  <input className={fieldClass} type="number" min={wholeItems ? 1 : undefined}
                    step={wholeItems ? 1 : 'any'} value={quantity}
                    onChange={(event) => updatePackage(index, 'quantity', event.target.value)} />
                </label>
                {!wholeItems && (
                  <label className="block text-sm font-semibold">
                    Unit
                    <select className={fieldClass} value={unit}
                      onChange={(event) => updatePackage(index, 'unit', event.target.value)}>
                      {unitNames.map((name) => <option key={name}>{name}</option>)}
                    </select>
                  </label>
                )}
              </div>
            </fieldset>
          ))}
        </div>
        <div className="mt-4 rounded-xl border border-violet-100 p-4" role="status">
          <p className="font-semibold text-violet-900">{result}</p>
          {first !== null && second !== null && (
            <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
              {[first, second].map((rate, index) => (
                <div className="min-w-0" key={PACKAGES[index]}>
                  <dt className="text-gray-600">{PACKAGES[index]}</dt>
                  <dd className="break-words font-semibold tabular-nums">{formatPrice.format(rate || 0)} per {baseUnit}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}
