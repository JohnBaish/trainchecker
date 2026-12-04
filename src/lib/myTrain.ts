// "My train" and "Tracking someone's train" (John, December 4th 2026; design/my-train/README.md): what they say when
// there's no train to choose, and remembering the train chosen on this device.
import type { Analysis } from './analyse.ts'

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

/** The train kept for this journey, if it's still within four hours of being chosen. */
export function keptFor(journey: string, now = Date.now()): Kept | null {
  const k = all()[journey]
  if (!k || (k.view !== 'train' && k.view !== 'track') || typeof k.id !== 'string' || typeof k.chosen !== 'number') return null
  return stillWanted(k, now, null) ? k : null
}
export function keep(journey: string, view: 'train' | 'track', id: string, now = Date.now()) {
  // Old ones are cleared as new ones are kept, so the list stays short.
  const v = Object.fromEntries(Object.entries(all()).filter(([, k]) => stillWanted(k, now, null)))
  save({ ...v, [journey]: { view, id, chosen: now } })
}
export function forget(journey: string) {
  const v = all()
  if (!(journey in v)) return
  delete v[journey]
  save(v)
}
