/** Parses a `limit` query value, falling back when it is missing or invalid. */
export function parseLimit(value: string | undefined, fallback = 30) {
  const limit = Number.parseInt(value ?? '', 10);
  return Number.isNaN(limit) ? fallback : Math.min(Math.max(limit, 1), 100);
}
