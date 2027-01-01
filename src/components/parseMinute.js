// Treat timestamps as wall-clock minutes in one shared zone, not browser-local dates.
export default function parseMinute(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T]([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  const [, y, m, d, h, min] = match.map(Number);
  if (y < 1000) return null;
  const time = Date.UTC(y, m - 1, d, h, min);
  const date = new Date(time);
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return time / 60000;
}
