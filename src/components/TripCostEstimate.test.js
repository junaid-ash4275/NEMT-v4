import { estimateTrip } from './TripCostEstimate';

const sample = { passenger: '24', empty: '6', vehicle: '0.8', hours: '1.5', rate: '20', fees: '6', payment: '75' };

test('includes empty mileage, labor and fees in break-even', () => {
  expect(estimateTrip(sample)).toEqual({ vehicle: 2400, labor: 3000, fees: 600, total: 6000, difference: 1500 });
});

test('distinguishes a shortfall, exact payment, zero payment and no quote', () => {
  expect(estimateTrip({ ...sample, payment: '50' }).difference).toBe(-1000);
  expect(estimateTrip({ ...sample, payment: '60' }).difference).toBe(0);
  expect(estimateTrip({ ...sample, payment: '0' }).difference).toBe(-6000);
  expect(estimateTrip({ ...sample, payment: '' }).difference).toBeNull();
});

test('rounds each cost line before summing to match the breakdown', () => {
  expect(estimateTrip({ ...sample, passenger: '1', empty: '0', vehicle: '0.335', hours: '1', rate: '0.335', fees: '0.335', payment: '1.02' }))
    .toEqual({ vehicle: 34, labor: 34, fees: 34, total: 102, difference: 0 });
});

test('does not calculate incomplete or invalid input', () => {
  for (const patch of [{ hours: '' }, { fees: '-1' }, { payment: 'Infinity' }, { empty: '1000001' }]) {
    expect(estimateTrip({ ...sample, ...patch }).message).toBeTruthy();
  }
});
