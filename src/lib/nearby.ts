// The stations nearest a place (John, December 16th 2026): for the location button in the station
// boxes. Positions from src/data/station-pos.json; the sums run on the device, and the place is
// never sent anywhere.
export type Positions = Record<string, [number, number]>

/** Distance in metres between two points (haversine). */
export function metres(a: [number, number], b: [number, number]): number {
  const r = Math.PI / 180, R = 6371000
  const dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** The `max` nearest stations, nearest first, with their distances in metres. */
export function nearest(at: [number, number], pos: Positions, max = 5): [string, number][] {
  return Object.entries(pos).map(([c, p]) => [c, metres(at, p)] as [string, number]).sort((x, y) => x[1] - y[1]).slice(0, max)
}

/** "0.3 miles", "1 mile", "1.4 miles", "12 miles" (tenths under ten miles). */
export function milesSay(m: number): string {
  const mi = m / 1609.344
  const n = mi < 10 ? Math.max(0.1, Math.round(mi * 10) / 10) : Math.round(mi)
  return `${n} ${n === 1 ? 'mile' : 'miles'}`
}
