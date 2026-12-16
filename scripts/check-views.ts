// The journey's three views (John, December 4th 2026; design/my-train/README.md): the addresses, what My train and
// Tracking someone's train say with no train to choose or the line closed, and remembering the train chosen (until 30
// minutes after it gets in, or four hours after it was chosen). Run: node scripts/check-views.ts
import { readFileSync } from 'node:fs'
import { trim } from '../api/live.ts'
import { analyse } from '../src/lib/analyse.ts'
import { AFTER_ARRIVAL, KEEP_HOURS, closedLine, forget, keep, keptFor, keptOf, noneToChoose, stillWanted, viewOfHash, viewSuffix } from '../src/lib/myTrain.ts'

let passed = 0, failed = 0
function eq(what: string, got: unknown, want: unknown) {
  if (JSON.stringify(got) === JSON.stringify(want)) { passed++; return }
  failed++
  console.log(`FAIL ${what}\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`)
}

// The addresses.
eq('All trains', viewOfHash('#RDG-PAD'), null)
eq('My train', viewOfHash('#RDG-PAD/mytrain'), 'train')
eq('Tracking', viewOfHash('#RDG-PAD/tracking'), 'track')
eq('the mock-ups\' /meet', viewOfHash('#RDG-PAD/meet'), 'track')
eq('a follow link is none of them', viewOfHash('#RDG-PAD/follow/1811-10781475-20261117'), null)
eq('suffixes', ['route', 'train', 'track'].map((v) => viewSuffix(v as 'route')), ['', '/mytrain', '/tracking'])

// No train to choose, and the line closed (drafts agreed by John, December 4th 2026).
const s = JSON.parse(readFileSync(new URL('../design/mockups/snapshots/20261117-1824-RDG-PAD.json', import.meta.url), 'utf8'))
const a = analyse(trim(s.from, s.to, s.taken, s.boards.map((b: { board: unknown }) => b.board)))
eq('evening, My train', noneToChoose('train', a), 'None of tonight’s trains from Reading to London Paddington is still on its way.')
eq('daytime, My train', noneToChoose('train', { ...a, now: '14:10' }), 'None of the trains from Reading to London Paddington is still on its way.')
eq('after midnight, My train', noneToChoose('train', { ...a, now: '00:40' }), 'None of tonight’s trains from Reading to London Paddington is still on its way.')
eq('Tracking', noneToChoose('track', a), 'No trains from Reading are due into London Paddington in the next three hours.')
eq('closed', closedLine('none', 'Reading', 'London Paddington'), 'National Rail says no trains are running between Reading and London Paddington today.')
eq('buses', closedLine('buses', 'Reading', 'London Paddington'), 'National Rail says buses are replacing trains between Reading and London Paddington today.')

// How long a train is kept.
const H = 3600_000, t0 = Date.UTC(2026, 11, 4, 17, 0)
const k = { view: 'train' as const, id: '10781475RDNGSTN_', chosen: t0 }
eq('just chosen', stillWanted(k, t0, null), true)
eq('three hours on, not in', stillWanted(k, t0 + 3 * H, null), true)
eq('four hours on, not in', stillWanted(k, t0 + KEEP_HOURS * H, null), true)
eq('a minute past four hours', stillWanted(k, t0 + KEEP_HOURS * H + 60_000, null), false)
eq('in 30 minutes ago', stillWanted(k, t0 + H, AFTER_ARRIVAL), true)
eq('in 31 minutes ago', stillWanted(k, t0 + H, AFTER_ARRIVAL + 1), false)
eq('in, but past four hours', stillWanted(k, t0 + 5 * H, 5), false)
eq('the clock a minute behind', stillWanted(k, t0 - 60_000, null), true)
eq('the clock put back over an hour', stillWanted(k, t0 - H - 60_000, null), false)

// Kept on the device: one per journey, forgotten by "Not this train?", old ones cleared.
const store = new Map<string, string>()
;(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: (x: string) => store.get(x) ?? null, setItem: (x: string, v: string) => { store.set(x, v) }, removeItem: (x: string) => { store.delete(x) },
}
eq('nothing kept', keptFor('#RDG-PAD', t0), null)
keep('#RDG-PAD', 'train', 'A1', t0)
eq('kept', keptFor('#RDG-PAD', t0 + H)?.id, 'A1')
eq('another journey untouched', keptFor('#PAD-RDG', t0 + H), null)
keep('#RDG-PAD', 'track', 'B2', t0 + H)
eq('the latest decides the view', [keptFor('#RDG-PAD', t0 + H)?.view, keptFor('#RDG-PAD', t0 + H)?.id], ['track', 'B2'])
// One of each (fresh look 2.5): tracking a train doesn't forget your own.
eq('my train kept beside the tracked one', [keptOf('#RDG-PAD', 'train', t0 + H)?.id, keptOf('#RDG-PAD', 'track', t0 + H)?.id], ['A1', 'B2'])
forget('#RDG-PAD', 'track')
eq('forgetting one view keeps the other', [keptOf('#RDG-PAD', 'train', t0 + H)?.id, keptOf('#RDG-PAD', 'track', t0 + H)], ['A1', null])
keep('#RDG-PAD', 'track', 'B2', t0 + H)
eq('gone after four hours', keptFor('#RDG-PAD', t0 + 6 * H), null)
keep('#PAD-RDG', 'train', 'C3', t0 + 6 * H)
eq('old ones cleared as new are kept', Object.keys(JSON.parse(store.get('trainchecker.mytrain')!)), ['#PAD-RDG'])
forget('#PAD-RDG')
eq('forgotten', keptFor('#PAD-RDG', t0 + 6 * H), null)
store.set('trainchecker.mytrain', 'not json')
eq('a spoilt store is ignored', keptFor('#RDG-PAD', t0), null)
store.set('trainchecker.mytrain', JSON.stringify({ '#RDG-PAD': { view: 'route', id: 'x', chosen: t0 } }))
eq('a store with the wrong shape is ignored', keptFor('#RDG-PAD', t0), null)

// The big times and the leaving line (John, December 5th 2026).
{
  const { bigTime, leaveLine } = await import('../src/lib/myTrain.ts')
  eq('big time: "am" dropped under "The 7.52am …"', bigTime('08:48', '07:52'), '8.48')
  eq('big time: kept across midday', bigTime('12:10', '11:40'), '12.10pm')
  eq('big time: kept on the hour', bigTime('09:00', '07:52'), '9am')
  eq('leaving: on time', leaveLine({ std: '07:52', etd: 'On time' }), { exp: '07:52', status: 'On time' })
  eq('leaving: late', leaveLine({ std: '07:52', etd: '07:58' }), { exp: '07:58', status: 'Six minutes late' })
  eq('leaving: a minute counts as on time', leaveLine({ std: '07:52', etd: '07:53' }), { exp: '07:53', status: 'On time' })
  eq('leaving: delayed', leaveLine({ std: '07:52', etd: 'Delayed' }), { exp: null, status: 'Delayed, no new time yet' })
}

console.log(`check-views: ${passed} passed, ${failed} failed`)
if (failed) process.exit(1)
