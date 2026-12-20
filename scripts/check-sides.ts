// Which side the platform is on (src/lib/platformSide.ts): Reading and Paddington (December 20th 2026).
import { readFileSync } from 'node:fs'
import { platformSide, withSide, type Positions, type SidesTable } from '../src/lib/platformSide.ts'

const t = JSON.parse(readFileSync(new URL('../src/data/platform-sides.json', import.meta.url), 'utf8')) as SidesTable
const pos = JSON.parse(readFileSync(new URL('../src/data/station-pos.json', import.meta.url), 'utf8')) as Positions
let ok = 0, bad = 0
const is = (got: unknown, want: unknown, what: string) => {
  if (got === want) ok++
  else { bad++; console.log(`FAIL ${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`) }
}
// Into Paddington from the west, whatever the stop before.
is(platformSide(t, 'PAD', '1', 'RDG', pos), 'right', 'PAD 1 from Reading')
is(platformSide(t, 'PAD', '2', 'RDG', pos), 'left', 'PAD 2 from Reading')
is(platformSide(t, 'PAD', '11', 'SLO', pos), 'right', 'PAD 11 from Slough')
is(platformSide(t, 'PAD', '12', 'EAL', pos), 'left', 'PAD 12 from Ealing Broadway')
is(platformSide(t, 'PAD', '14', 'HAY', pos), 'right', 'PAD 14 from Hayes')
is(platformSide(t, 'PAD', 'A', 'ACC', pos), 'right', 'PAD A from Acton Main Line (Elizabeth Line, eastbound)')
is(platformSide(t, 'PAD', 'B', 'BDS', pos), 'right', 'PAD B from Bond Street (Elizabeth Line, westbound)')
// No train comes into a terminus from the east, nor into platform B from the west.
is(platformSide(t, 'PAD', '9', 'BDS', pos), null, 'PAD 9 from the east')
is(platformSide(t, 'PAD', 'B', 'EAL', pos), null, 'PAD B from the west')
is(platformSide(t, 'PAD', '13', 'RDG', pos), null, 'PAD 13 (not in the table)')
// Reading's through platforms: the side swaps with the way the train is going.
is(platformSide(t, 'RDG', '9', 'PAD', pos), 'left', 'RDG 9 from Paddington')
is(platformSide(t, 'RDG', '9', 'DID', pos), 'right', 'RDG 9 from Didcot Parkway')
is(platformSide(t, 'RDG', '10', 'TWY', pos), 'right', 'RDG 10 from Twyford')
is(platformSide(t, 'RDG', '15', 'TWY', pos), 'left', 'RDG 15 from Twyford')
is(platformSide(t, 'RDG', '15A', 'TWY', pos), 'left', 'RDG 15A as 15')
is(platformSide(t, 'RDG', '7', 'RDW', pos), 'right', 'RDG 7 from Reading West')
is(platformSide(t, 'RDG', '14', 'EAR', pos), 'right', 'RDG 14 from Earley')
is(platformSide(t, 'RDG', '13', 'WKM', pos), 'left', 'RDG 13 from Wokingham')
is(platformSide(t, 'RDG', '11', 'TLH', pos), 'right', 'RDG 11 from Tilehurst')
is(platformSide(t, 'RDG', '8', 'OXF', pos), 'left', 'RDG 8 from Oxford')
// The bays: 1 to 3 from the west only, 4 to 6 from the east only.
is(platformSide(t, 'RDG', '2', 'RDW', pos), 'right', 'RDG 2 from Reading West')
is(platformSide(t, 'RDG', '2', 'TWY', pos), null, 'RDG 2 from the east')
is(platformSide(t, 'RDG', '5', 'WKM', pos), 'right', 'RDG 5 from Wokingham')
is(platformSide(t, 'RDG', '4', 'EAR', pos), 'left', 'RDG 4 from Earley')
is(platformSide(t, 'RDG', '6', 'DID', pos), null, 'RDG 6 from the west')
// Elsewhere, nothing.
is(platformSide(t, 'TWY', '1', 'RDG', pos), null, 'Twyford (not in the table)')
is(platformSide(t, 'RDG', '9', 'RDG', pos), null, 'no stop before')
is(withSide('Your train is due into platform 8, by Burger King. Cross the concourse.', 'left'), 'Your train is due into platform 8, by Burger King. The platform will be on the train’s left as it comes in (on your right if you’re facing backwards). Cross the concourse.', 'after the first sentence')
is(withSide('Your train is due into platform 9.', 'right'), 'Your train is due into platform 9. The platform will be on the train’s right as it comes in (on your left if you’re facing backwards).', 'a one-sentence answer')
is(withSide('Something else.', 'left'), 'Something else. The platform will be on the train’s left as it comes in (on your right if you’re facing backwards).', 'otherwise at the end')
is(withSide('Your train is due into platform 9.', null), 'Your train is due into platform 9.', 'no side, unchanged')
// Every platform in the table has a side for at least one way in.
for (const [crs, st] of Object.entries(t)) for (const [p, s] of Object.entries(st.p)) is(s[0] !== null || s[1] !== null, true, `${crs} ${p} has a side`)
console.log(`check-sides: ${ok} passed, ${bad} failed`)
if (bad) process.exit(1)
