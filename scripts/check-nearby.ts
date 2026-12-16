// Checks for the stations near you (lib/nearby.ts; John, December 16th 2026).
import { readFileSync } from 'node:fs'
import { milesSay, nearest, type Positions } from '../src/lib/nearby.ts'

const pos = JSON.parse(readFileSync(new URL('../src/data/station-pos.json', import.meta.url), 'utf8')) as Positions
let passed = 0, failed = 0
const ok = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) passed++
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`) }
}
// On Reading station's own point: Reading first, at no distance.
const rdg = nearest(pos.RDG, pos)
ok('Reading first', rdg[0][0], 'RDG')
ok('Reading at 0', rdg[0][1], 0)
ok('five', rdg.length, 5)
ok('nearest first', rdg.every((x, i) => i === 0 || x[1] >= rdg[i - 1][1]), true)
// Reading West is the next station along (about a mile).
ok('Reading West among them', rdg.some(([c]) => c === 'RDW'), true)
ok('3 asked', nearest(pos.PAD, pos, 3).length, 3)
ok('miles small', milesSay(10), '0.1 miles')
ok('miles tenths', milesSay(1609.344 * 1.44), '1.4 miles')
ok('one mile', milesSay(1609.344), '1 mile')
ok('miles whole', milesSay(1609.344 * 12.4), '12 miles')
console.log(`check-nearby: ${passed} passed, ${failed} failed`)
if (failed) process.exit(1)
