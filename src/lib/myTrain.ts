// "My train" and "Tracking someone's train" (John, December 4th 2026; design/my-train/README.md): what they say when
// there's no train to choose, and remembering the train chosen on this device.
import { diff, type Analysis } from './analyse.ts'
import { num, t12 } from './sentences.ts'

export type View = 'route' | 'train' | 'track'

/** The address after "#" for each view: #RDG-PAD, #RDG-PAD/mytrain, #RDG-PAD/tracking (the mock-ups' /meet too). */
export function viewOfHash(hash: string): View | null {
  if (/\/mytrain$/.test(hash)) return 'train'
  if (/\/(tracking|meet)$/.test(hash)) return 'track'
  return null
}
export const viewSuffix = (v: View) => (v === 'train' ? '/mytrain' : v === 'track' ? '/tracking' : '')

/** With no train to choose, once the last train has gone (Claude's drafts, agreed by John, December 4th 2026). */
export function noneToChoose(mode: 'train' | 'track', a: Analysis): string {
  if (mode === 'track') return `No trains from ${a.from} are due into ${a.to} in the next three hours.`
  const h = Number(a.now.slice(0, 2))
  return `None of ${h >= 18 || h < 4 ? 'tonight’s' : 'the'} trains from ${a.from} to ${a.to} is still on its way.`
}

/** The line closed today, before the link to National Rail's advice (John: "Their advice is here", December 4th 2026). */
export function closedLine(how: 'buses' | 'none', from: string, to: string): string {
  return how === 'buses'
    ? `National Rail says buses are replacing trains between ${from} and ${to} today.`
    : `National Rail says no trains are running between ${from} and ${to} today.`
}

// The train chosen, kept on this device (John, December 4th 2026): until 30 minutes after it gets in, or four hours
// after it was chosen, whichever comes first. One per journey; "Not this train?" forgets it.
export type Kept = { view: 'train' | 'track'; id: string; chosen: number }
export const KEEP_HOURS = 4
export const AFTER_ARRIVAL = 30
/** How far ahead My train's list goes, in minutes (John, December 5th 2026). */
export const MY_TRAIN_AHEAD = 180
const KEY = 'trainchecker.mytrain'

/** Whether a kept train is still wanted: `now` and `chosen` in milliseconds; `inFor` minutes since it got in (null: not in). */
export function stillWanted(k: Kept, now: number, inFor: number | null): boolean {
  // A clock put back by more than an hour (a phone's date wrong, then corrected) counts as gone too.
  if (now - k.chosen > KEEP_HOURS * 3600_000 || now < k.chosen - 3600_000) return false
  return inFor === null || inFor <= AFTER_ARRIVAL
}

function all(): Record<string, Kept> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}')
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
}
function save(v: Record<string, Kept>) {
  try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* not kept; the page still works */ }
}

// One of each per journey (fresh look 2.5, December 16th 2026): tracking someone's train no longer forgets your own.
// My train is kept under the journey ("#RDG-PAD", as before), Tracking's under "#RDG-PAD/tracking".
const slot = (journey: string, view: 'train' | 'track') => (view === 'track' ? `${journey}/tracking` : journey)
function valid(k: Kept | undefined, view: 'train' | 'track', now: number): Kept | null {
  if (!k || k.view !== view || typeof k.id !== 'string' || typeof k.chosen !== 'number') return null
  return stillWanted(k, now, null) ? k : null
}

/** The train kept for this journey in one view, if it's still within four hours of being chosen. */
export function keptOf(journey: string, view: 'train' | 'track', now = Date.now()): Kept | null {
  return valid(all()[slot(journey, view)], view, now)
}
/** The one chosen most recently, of the two (it decides which view the journey opens in). */
export function keptFor(journey: string, now = Date.now()): Kept | null {
  const a = keptOf(journey, 'train', now), b = keptOf(journey, 'track', now)
  return a && b ? (b.chosen > a.chosen ? b : a) : a ?? b
}
export function keep(journey: string, view: 'train' | 'track', id: string, now = Date.now()) {
  // Old ones are cleared as new ones are kept, so the list stays short.
  const v = Object.fromEntries(Object.entries(all()).filter(([, k]) => stillWanted(k, now, null)))
  save({ ...v, [slot(journey, view)]: { view, id, chosen: now } })
}
/** Forgets the train kept in one view, or in both. */
export function forget(journey: string, view?: 'train' | 'track') {
  const v = all()
  const keys = view ? [slot(journey, view)] : [slot(journey, 'train'), slot(journey, 'track')]
  if (!keys.some((k) => k in v)) return
  for (const k of keys) delete v[k]
  save(v)
}

/** The big times in the panel drop "am" or "pm" when the train's name above already says it (John, December 5th 2026):
 *  "8.48" under "The 7.52am from Reading". Kept when it changes ("12.10pm" under "The 11.40am …") and on the hour ("9pm"). */
export function bigTime(t: string, named: string): string {
  const said = t12(t), ref = t12(named)
  const half = (x: string) => x.match(/(am|pm)$/)?.[1]
  return said.includes('.') && half(said) && half(said) === half(ref) ? said.slice(0, -2) : said
}

/** Under "Expected to leave Reading", before the train has gone (John, December 5th 2026), as the arrival's line. */
export function leaveLine(s: { std: string; etd: string | null; cancelled?: boolean }): { exp: string | null; status: string } {
  if (s.cancelled) return { exp: null, status: 'Cancelled' }
  if (s.etd === 'Delayed') return { exp: null, status: 'Delayed, no new time yet' }
  if (s.etd && /^\d\d:\d\d$/.test(s.etd)) {
    const late = diff(s.std, s.etd)
    if (late >= 2) return { exp: s.etd, status: `${num(late)} ${late === 1 ? 'minute' : 'minutes'} late`.replace(/^./, (c) => c.toUpperCase()) }
  }
  return { exp: s.etd && /^\d\d:\d\d$/.test(s.etd) ? s.etd : s.std, status: 'On time' }
}
