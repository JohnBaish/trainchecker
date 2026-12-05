// "Check my connection" (John, November 21st 2026): the sums and every sentence. You're on a train
// from A to B and changing at B for C. The wording of the four answers and the smaller pieces was
// drafted by Claude on real boards and edited by John the same day; anything marked "draft" below
// is Claude's and not yet agreed. scripts/check-connection.ts holds the agreed sentences.
import { onceSay } from './timesSaid.ts'
import { diff, isTime, type Service } from './analyse.ts'
import { dueSay, num, rangeSay, t12 } from './sentences.ts'
import type { Onward } from '../../api/connect.ts'
import { howToGet, type StationLinks } from './platformLinks.ts'

export type Band = 'fine' | 'tight' | 'unlikely' | 'missed'
/** John, November 21st 2026: five, four or three minutes is tight; two or one looks unlikely;
 *  none or less, you won't make it. */
export const band = (gap: number): Band => (gap >= 6 ? 'fine' : gap >= 3 ? 'tight' : gap >= 1 ? 'unlikely' : 'missed')
const RANK: Record<Band, number> = { missed: 0, unlikely: 1, tight: 2, fine: 3 }

/** The train you're on, from the journey's own board (api/live.ts). */
export type Mine = { id: string; std: string; sta: string | null; exp: string | null; arrived: boolean; lateBy: number }
export function mineOf(s: Service): Mine {
  const arrived = isTime(s.ata) || s.ata === 'On time'
  const exp = isTime(s.ata) ? s.ata : s.ata === 'On time' ? s.sta : isTime(s.eta) ? s.eta : s.eta === 'On time' ? s.sta : null
  return { id: s.id.slice(0, 8), std: s.std, sta: s.sta, exp, arrived, lateBy: exp && s.sta ? diff(s.sta, exp) : 0 }
}

/** When an onward train is expected to leave; null when it's "Delayed" with no time. */
export const leaves = (t: Onward): string | null => (isTime(t.etd) ? t.etd : t.etd === 'Delayed' ? null : t.std)

/** When an onward train reaches C: the expected time, or the timetabled one when there's no
 *  expected time (John, November 21st 2026). */
export const reaches = (t: Onward): string | null => (isTime(t.eta) ? t.eta : t.sta)

export type Speed = 'fast' | 'slower' | 'elizabeth'
const SPEED: Record<Speed, string> = { fast: 'fast', slower: 'slower', elizabeth: 'Elizabeth Line' }
/** Fast, slower and Elizabeth Line trains from B to C, by the page's own rule (speedGroups() in
 *  sentences.ts): fast is no more than a quarter longer than the quickest, or within 10 minutes of
 *  it; the Elizabeth Line apart when it's slower; no split unless the slower ones usually take 10
 *  minutes longer. Empty when every train is much the same. John, November 21st 2026: Reading to
 *  Paddington's trains aren't all alike. */
export function speeds(trains: Onward[]): Map<string, Speed> {
  const t = trains.filter((x) => x.sta).map((x) => ({ id: x.id, mins: diff(x.std, x.sta!), eliz: /elizabeth/i.test(x.operator) }))
  const out = new Map<string, Speed>()
  if (!t.length) return out
  const q = Math.min(...t.map((x) => x.mins)), lim = Math.max(q * 1.25, q + 10)
  const eliz = t.filter((x) => x.eliz && x.mins > lim), rest = t.filter((x) => !eliz.includes(x))
  const mid = (g: typeof t) => g.map((x) => x.mins).sort((m, n) => m - n)[Math.floor(g.length / 2)]
  let fast = rest.filter((x) => x.mins <= lim), slow = rest.filter((x) => x.mins > lim)
  if (slow.length && fast.length && mid(slow) - mid(fast) < 10) { fast = rest; slow = [] }
  if (!slow.length && !eliz.length) return out
  for (const x of fast) out.set(x.id, 'fast')
  for (const x of slow) out.set(x.id, 'slower')
  for (const x of eliz) out.set(x.id, 'elizabeth')
  return out
}
/** A train in the row of others to ask about: "3.29pm Elizabeth Line, arrives 4.25" ("pm" once) where the
 *  trains differ in speed, otherwise just "3.39pm". */
export function chipLabel(t: Onward, sp: Map<string, Speed>): string {
  const k = sp.get(t.id), there = reaches(t)
  return `${t12(t.std)}${k ? ` ${SPEED[k]}` : ''}${sp.size && there ? `, arrives ${dueSay(t.std, there)}` : ''}`
}

/** In the order they're expected to leave; two at the same minute, the one that gets there first. */
function ordered(arr: string, trains: Onward[]) {
  return trains.map((t) => ({ t, exp: leaves(t), g: diff(arr, leaves(t) ?? t.std), a: reaches(t) ? diff(arr, reaches(t)!) : null }))
    .sort((x, y) => x.g - y.g || (x.a ?? 9999) - (y.a ?? 9999))
}

/** The trains you could ask about: from ten minutes before yours gets in, in the order they're
 *  expected to leave, six at most. Slower trains stay in, as people may be booked on them (John). */
export function choices(mine: Mine, trains: Onward[]): Onward[] {
  if (!mine.exp) return []
  // From the earlier of the timetabled and expected arrival, so the planned connection is offered too.
  const from = mine.sta && diff(mine.sta, mine.exp) > 0 ? mine.sta : mine.exp
  return ordered(mine.exp, trains).filter((x) => diff(from, x.exp ?? x.t.std) >= -10).slice(0, 6).map((x) => x.t)
}
/** The planned connection (John, November 29th 2026): the first train to C leaving at least five
 *  minutes after your train's timetabled arrival, by the timetable; the railway's own minimum
 *  connection times aren't in the data we have (all 34 station files checked). */
export const PLAN_GAP = 5
/** The one it answers about first: your own train if it carries on to C, or the planned connection
 *  (a cancelled one counts, so the page can say so); without a timetabled arrival, the first you'd
 *  have at least a minute for. */
export function firstChoice(mine: Mine, trains: Onward[]): Onward | null {
  if (!mine.exp) return null
  const own = trains.find((t) => t.id === mine.id)
  if (own) return own
  if (mine.sta) {
    const plan = trains.filter((t) => diff(mine.sta!, t.std) >= PLAN_GAP)
      .sort((x, y) => diff(mine.sta!, x.std) - diff(mine.sta!, y.std) || (reaches(x) && reaches(y) ? diff(reaches(y)!, reaches(x)!) : 0))[0]
    if (plan) return plan
  }
  return choices(mine, trains).find((t) => diff(mine.exp!, leaves(t) ?? t.std) >= 1) ?? null
}

const minutes = (n: number) => `${num(n)} minute${n === 1 ? '' : 's'}`
/** An hour or more, to the nearest quarter of an hour, with "almost" or "more than" when it isn't
 *  exact (John, November 21st 2026): 94 minutes is "more than an hour and a half". */
export function longWait(n: number): string {
  const q = Math.round(n / 15) * 15, h = Math.floor(q / 60), part = q % 60
  const amount = h === 1 ? (part === 0 ? 'an hour' : `an hour and ${part === 15 ? 'a quarter' : part === 30 ? 'a half' : 'three quarters'}`)
    : part === 0 ? `${num(h)} hours` : `${num(h)} and ${part === 15 ? 'a quarter' : part === 30 ? 'a half' : 'three quarter'} hours`
  return `${n < q ? 'almost ' : n > q ? 'more than ' : ''}${amount}`
}
export const aWait = (n: number) => (n >= 60 ? `a wait of ${longWait(n)}` : `${n === 8 || n === 11 || n === 18 ? 'an' : 'a'} ${num(n)}-minute wait`)

/** "pm" said with the first time and again only when it changes. */
function clockOnce() {
  const once = onceSay()
  return (hhmm: string) => once(t12(hhmm))
}

export type Answer = { kind: Band | 'through' | 'none' | 'unknown' | 'early'; text: string }
/** Too early to say (John, November 29th 2026): your train leaves A more than an hour from now and
 *  isn't shown as late, so the times are still only the timetable's. The hour is Claude's, to tune. */
export const EARLY = 60
/** How far ahead the onward trains are asked (api/connect.ts's ONWARD_WINDOWS reach 239 minutes). */
const ONWARD_REACH = 239
export type Asked = {
  now: string // "HH:MM", when the boards were fetched
  from: string; at: string; to: string // the names of A, B and C
  mine: Mine
  arrPlatform: string | null
  trains: Onward[]
  chosen: string | null // an onward train's id; null for the first choice
  links?: StationLinks | null // how B's platforms connect, from OpenStreetMap
}

export function answer(o: Asked): Answer {
  const { mine, to } = o
  const say = clockOnce()
  // Line 12: when your train is still more than half an hour from B.
  const far = mine.exp && diff(o.now, mine.exp) > 30 ? ' These times can change, so it’s worth checking again later.' : ''
  if (!mine.exp) {
    // Draft.
    return { kind: 'unknown', text: `Your train from ${o.from} is delayed, with no time given yet, so Trainchecker can’t work out your connection. It’s worth checking again later.` }
  }
  const arr = mine.exp
  const list = ordered(arr, o.trains)
  const sp = speeds(o.trains)
  const first = o.chosen ? o.trains.find((t) => t.id === o.chosen) ?? null : firstChoice(mine, o.trains)
  // The planned connection, said conditionally (John, November 29th 2026); not when a train is chosen.
  const planned = !o.chosen && !!first && first.id !== mine.id && !!mine.sta
  if (!first) {
    // Your train gets in near the end of what the boards show (draft, November 29th 2026).
    if (diff(o.now, mine.exp) > ONWARD_REACH - 40) return { kind: 'none', text: `Your train from ${o.from} is due in at ${say(mine.exp)}, and Trainchecker can’t see trains from ${o.at} to ${to} that far ahead yet. It’s worth checking again nearer the time.` }
    // Draft: "four", as that's how far ahead the boards are asked.
    return { kind: 'none', text: `Trainchecker can’t see a train from ${o.at} to ${to} in the next four hours${list.length ? ' that leaves after yours gets in' : ''}.` }
  }
  // Line 9: no change needed.
  if (first.id === mine.id && !first.cancelled) {
    const there = isTime(first.eta) ? first.eta : first.eta === 'On time' ? first.sta : null
    return { kind: 'through', text: `You don’t need to change: the train you’re on carries on to ${to}${there ? `, and is expected there at ${say(there)}` : ''}.${far}` }
  }
  const after = (id: string, min = -999) => {
    const i = list.findIndex((x) => x.t.id === id)
    return list.slice(i + 1).find((x) => !x.t.cancelled && x.exp && x.t.id !== mine.id && x.g >= min) ?? null
  }
  type Row = (typeof list)[number]
  /** Trains you could catch that leave no earlier than this one and get to C sooner. */
  const quicker = (x: Row) => list.filter((y) => y !== x && !y.t.cancelled && y.exp && y.t.id !== mine.id && y.g >= 1 && y.g >= x.g && x.a !== null && y.a !== null && y.a < x.a)
  /** The next one to suggest: not one that a later train overtakes. */
  const next = (id: string, min: number) => {
    const i = list.findIndex((x) => x.t.id === id)
    return list.slice(i + 1).find((x) => !x.t.cancelled && x.exp && x.t.id !== mine.id && x.g >= min && !quicker(x).length) ?? null
  }
  // "the 3.29pm Elizabeth Line train", "the 3.27 fast train"; plain "the 3.39pm" where trains are alike.
  const named = (t: Onward) => `${say(t.std)}${sp.has(t.id) ? ` ${SPEED[sp.get(t.id)!]} train` : ''}`
  /** "Torquay at 4.15, 26 minutes later than planned" (John, November 29th 2026), or "" without a time there. */
  const gets = (t: Onward, base: string | null, plan: boolean) => {
    const th = reaches(t)
    if (!th) return ''
    const d = base ? diff(base, th) : 0
    return `${to} at ${say(th)}${d > 0 ? `, ${d >= 60 ? longWait(d) : minutes(d)} later${plan ? ' than planned' : ''}` : ''}`
  }
  const fromP = (t: Onward) => (t.platform ? ` from platform ${t.platform}` : '')
  /** An alternative when the plan has gone wrong: "would give you 24 minutes to change trains and get you to …". */
  const altGive = (x: { t: Onward; g: number }, base: string | null) => {
    const g = gets(x.t, base, true), and = g ? ` and get you to ${g}` : ''
    const b = band(x.g)
    return b === 'unlikely' ? `would only give you ${minutes(x.g)} to change trains, which looks unlikely${g ? `, and get you to ${g}` : ''}`
      : b === 'tight' ? `would give you ${minutes(x.g)} to change trains, which is going to be tight${g ? `, and get you to ${g}` : ''}`
      : `would give you ${x.g >= 70 ? longWait(x.g) : minutes(x.g)} to change trains${and}`
  }
  /** "You're coming into platform 3 and you'll want platform 1, over the bridge." for an alternative. */
  const platFor = (t: Onward) => {
    const mineP = o.arrPlatform, p = t.platform
    if (!mineP || !p) return ''
    if (mineP === p) return ` You’re coming into platform ${mineP}, and that train leaves from the same platform.`
    const how = howToGet(o.links, mineP, p)
    return ` You’re coming into platform ${mineP} and you’ll want platform ${p}${how ? `, ${how}` : ''}.`
  }
  /** When the planned connection has gone: the next one, and a comfortable one if that's tight too. */
  const instead2 = (fromId: string, base: string | null, lead: string) => {
    const n = next(fromId, 1)
    if (!n) return ` Trainchecker can’t see a later train to ${to} in the next four hours.`
    let t = `${lead}the ${named(n.t)}${fromP(n.t)}`
    const easy = band(n.g) === 'fine' ? null : next(n.t.id, 6)
    t += lead.endsWith('is ') && !lead.startsWith(' The') ? `. It ${altGive(n, base)}.` : `, which ${altGive(n, base)}.`
    if (easy) t += ` The next connection which looks comfortable is the ${named(easy.t)}${fromP(easy.t)}, which ${altGive(easy, base)}.`
    return t + platFor((easy ?? n).t)
  }

  let text = ''
  let c = list.find((x) => x.t.id === first.id)!
  let instead = ''
  let over: Row | null = null
  // Line 10: the one you wanted is cancelled, so the answer is about the next.
  const planBase = planned ? first!.sta : null
  if (c.t.cancelled && planned) {
    // Case 5 (John, November 29th 2026).
    return { kind: 'none', text: `The ${named(c.t)} to ${to} has been cancelled, so if that’s the one you’d planned on taking${instead2(c.t.id, planBase, ', the next one is ')}${far}` }
  }
  if (c.t.cancelled) {
    text = `The ${named(c.t)} to ${to} has been cancelled. `
    const n = after(c.t.id, 1)
    if (!n) return { kind: 'none', text: `${text}Trainchecker can’t see a later train to ${to} in the next four hours.` }
    c = n
    instead = ' instead'
  }
  if (!c.exp) {
    // Draft.
    const n = after(c.t.id, 1)
    return { kind: 'unknown', text: `${text}The ${named(c.t)} to ${to} is delayed, with no time given yet, so Trainchecker can’t tell how long you’d have.${n ? ` The next one is the ${named(n.t)}${n.t.platform ? ` from platform ${n.t.platform}` : ''}.` : ''}${far}` }
  }

  const gap = c.g, kind = band(gap)
  const late = diff(c.t.std, c.exp)
  // The change only works because the onward train is late (John: say it may make up time).
  const relies = late > 0 && RANK[band(diff(arr, c.t.std))] < RANK[kind]
  const lead = named(c.t)
  const early = !mine.arrived && mine.lateBy < 1 && diff(o.now, mine.std) > EARLY && late < 1 && (kind === 'fine' || kind === 'tight')
  const arrive = early ? `Your train is due in at ${say(arr)}`
    : mine.arrived ? `Your train from ${o.from} got in at ${say(arr)}` // draft
    : mine.lateBy >= 1 ? `Your train from ${o.from} is running ${minutes(mine.lateBy)} late and is now expected in at ${say(arr)}`
    : mine.lateBy <= -1 ? `Your train from ${o.from} is expected to arrive a little early, at ${say(arr)}` // draft
    : `Your train from ${o.from} is expected to arrive on time at ${say(arr)}`
  const showing = c.t.destination && c.t.destination !== to ? c.t.destination : null

  // The planned train is running late and another you could comfortably catch leaves before it and gets you
  // there at least two minutes sooner (John, November 29th 2026, Guildford to London Waterloo): lead with that one.
  if (planned && !instead && late >= 1 && (kind === 'fine' || kind === 'tight') && reaches(c.t)) {
    const ca = reaches(c.t)!
    const b = list.filter((x) => !x.t.cancelled && x.exp && x.t.id !== mine.id && x.t.id !== c.t.id && x.g >= 6 && x.g < c.g
      && reaches(x.t) && diff(reaches(x.t)!, ca) >= 2)
      .sort((x, y) => diff(reaches(y.t)!, reaches(x.t)!) || x.g - y.g)[0]
    if (b) {
      const bt = reaches(b.t)!, d = planBase ? diff(planBase, bt) : 0
      text += `If you’d planned on taking the ${lead} to ${to}, it’s running ${minutes(late)} late and is now expected to leave at ${say(c.exp)}, getting there at ${say(ca)}. `
      text += `The ${named(b.t)}${fromP(b.t)} leaves before it and gets you there sooner, at ${say(bt)}${d > 0 ? `, ${d >= 60 ? longWait(d) : minutes(d)} later than planned` : ''}. `
      text += `${arrive}, which would give you ${minutes(b.g)} to change trains.${platFor(b.t)}`
      const i = list.indexOf(b)
      const n = list.slice(i + 1).find((x) => !x.t.cancelled && x.exp && x.t.id !== mine.id && x.t.id !== c.t.id && x.g >= 1 && !quicker(x).length)
      if (n) { const nm = named(n.t), g = gets(n.t, planBase, true); text += ` The one after that is the ${nm}${fromP(n.t)}, which would give you ${aWait(n.g)}${g ? ` and get you to ${g}` : ''}.` }
      return { kind: band(b.g), text: text + far }
    }
  }
  if (planned && (kind === 'missed' || kind === 'unlikely')) {
    // Cases 3 and 4 (John, November 29th 2026): your own train first, then the plan, conditionally.
    text += kind === 'missed' ? `${arrive}, so you won’t make the ${lead} to ${to}, if that’s the one you’d planned on taking.`
      : `${arrive}, so you’d only have ${minutes(gap)} to change, if you’d planned on taking the ${lead} to ${to}. That looks unlikely.`
    return { kind, text: text + instead2(c.t.id, planBase, ' The next one is ') + far }
  }
  if (kind === 'missed') {
    const when = gap === 0 ? `just as it’s ${late > 0 ? 'expected' : 'due'} to leave` : `${minutes(-gap)} after the ${to} train is ${late > 0 ? 'expected' : 'due'} to leave` // the second: draft
    text += `You won’t make the ${lead} to ${to}${instead}. ${arrive}, ${when}.`
  } else {
    const told = relies && kind === 'tight'
    const lateMine = planned && kind === 'tight' && !told && mine.lateBy >= 1 && !mine.arrived
    // A long wait, more than 40 minutes (John, November 22nd 2026): a firm opening rather than "you
    // should be fine", "between trains", and "currently expected"; the time in words from 70 minutes.
    const long = kind === 'fine' && gap > 40
    const isNext = !instead && (!o.chosen || o.chosen === firstChoice(mine, o.trains)?.id)
    if (long) {
      text += isNext ? `The next connecting train to ${to} is the ${lead}, which is going to give you quite a wait at ${o.at}. `
        : `If you’re planning to get the ${lead} to ${to}${instead}, that’s quite a wait at ${o.at}. `
      text += `You’ll have ${gap >= 70 ? longWait(gap) : minutes(gap)} between trains. `
    } else if (early) {
      // Case 8 (John, November 29th 2026): not "you should be fine" from the timetable alone.
      text += `If you’re planning to get the ${lead} to ${to}${instead}, it’s too early to say how the change will go. Your train doesn’t leave ${o.from} until ${say(mine.std)}, so for now Trainchecker can only go on the timetable, which says you’ll have ${minutes(gap)} to change trains. `
    } else if (lateMine) {
      // Case 2 (John, November 29th 2026): your late train leaves you only a few minutes.
      text += `If you’re planning to get the ${lead} to ${to}, it’s going to be tight. `
    } else {
      text += `If you’re planning to get the ${lead} to ${to}${instead}, ${kind === 'fine' ? 'you should be fine' : kind === 'tight' ? 'it’s going to be tight' : 'that looks unlikely'}. `
      text += told ? `It’s running ${minutes(late)} late, which gives you ${minutes(gap)} to change trains. `
        : kind === 'unlikely' ? `You’d only have ${minutes(gap)} to change trains. ` : `You’ll have ${minutes(gap)} to change trains. `
    }
    const leave = early && !told ? `the ${to} train is due to leave at ${say(c.exp)}` // draft
      : told ? `the ${to} train is now expected to leave at ${say(c.exp)}`
      : long ? (late >= 1 ? `the ${to} train is currently expected to leave ${minutes(late)} late, at ${say(c.exp)}` : `the ${to} train is currently expected to leave on time`)
      : late >= 1 ? `the ${to} train is expected to leave ${minutes(late)} later than planned at ${say(c.exp)}`
      : `the ${to} train is expected to leave on time at ${say(c.exp)}`
    const p = c.t.platform, mineP = o.arrPlatform
    // Where we don't know the platform you're coming into, we just don't say (John).
    // "…expected to leave on time at 3.29, getting there at 4.25." (John, November 21st 2026: more
    // natural than a sentence of its own.) The expected time, or the timetabled one.
    const there = reaches(c.t)
    text += lateMine ? `${arrive}, which leaves you ${minutes(gap)} to change trains. ${leave.charAt(0).toUpperCase()}${leave.slice(1)}${!mineP && p ? ` from platform ${p}` : ''}${there ? `, getting there at ${say(there)}` : ''}.`
      : `${arrive}, and ${leave}${!mineP && p ? ` from platform ${p}` : ''}${there ? `, getting there at ${say(there)}` : ''}.`
    if (!mineP && p && showing) text += ` It’ll be showing on the departure board as the ${showing} train.`
    if (relies) text += ' It may make up time, so don’t count on it.'
    // A later train that gets there sooner (John agreed, November 21st 2026).
    over = quicker(c).sort((x, y) => x.a! - y.a! || x.g - y.g)[0] ?? null
    // Both platforms in one sentence where there are two trains to tell apart (John).
    const both = !!(over && over.t.platform && mineP && p && mineP !== p)
    if (over) text += ` The ${named(over.t)}${!both && over.t.platform ? ` from platform ${over.t.platform}` : ''} leaves ${over.g === c.g ? 'at the same time' : 'later'} but gets there sooner, at ${say(reaches(over.t)!)}.`
    if (mineP && p) {
      // How to get there: "over the footbridge" and so on (John, November 21st 2026).
      const how = howToGet(o.links, mineP, p)
      const how2 = both ? howToGet(o.links, mineP, over!.t.platform!) : ''
      const one = `platform ${p} for the ${named(c.t)}`, two = both ? `platform ${over!.t.platform} for the ${named(over!.t)}` : ''
      const wants = !both ? '' : how && how === how2 ? `${one}, or ${two}, both ${how}`
        : `${one}${how ? `, ${how},` : ','} or ${two}${how2 ? `, ${how2}` : ''}`
      text += mineP === p ? ` You’re coming into platform ${mineP}, and the ${to} train leaves from the same platform${showing ? `, showing as the ${showing} train` : ''}.`
        : both ? ` You’re coming into platform ${mineP} and you’ll want ${wants}.${showing ? ` The ${named(c.t)} will be showing on the departure board as the ${showing} train.` : ''}`
        // "for the 3.27" where the route has more than one kind of train (John).
        : ` You’re coming into platform ${mineP} and you’ll want platform ${p}${sp.size ? ` for the ${say(c.t.std)}` : ''}${how ? `, ${how}` : ''}${showing ? `, where your train will be showing on the departure board as the ${showing} train` : ''}.`
    } else if (!p) {
      text += `${mineP ? ` You’re coming into platform ${mineP}.` : ''} The platform for the ${to} train hasn’t been announced yet.${showing ? ` It’ll be showing on the departure board as the ${showing} train.` : ''}`
    }
  }

  // The next one: after "fine" too, without "if you miss it" (John: a packet of crisps).
  const n = next(c.t.id, 1)
  if (n && n === over) {
    // Already named as the quicker train.
  } else if (n) {
    const from = n.t.platform ? ` from platform ${n.t.platform}` : ''
    const opener = kind === 'fine' ? 'The one after that is' : kind === 'tight' ? 'If you miss it, the next one is' : 'The next one is'
    const b = band(n.g)
    // "The one after that is two minutes later, the 6.47 from platform 9B" (John, November 21st
    // 2026), when it leaves within ten minutes of the first (the limit is Claude's).
    const d = n.g - c.g
    const later = kind === 'fine' && d >= 1 && d < 10 ? `${minutes(d)} later, ` : ''
    text += ` ${opener} ${later}the ${named(n.t)}${from}`
    // Its arrival, and how much later (John, November 29th 2026): "than planned" once the plan has gone wrong.
    const wrong = planned && kind !== 'fine'
    const base = wrong ? planBase : reaches(c.t)
    const g = gets(n.t, base, wrong)
    text += b === 'unlikely' ? `. You’d only have ${minutes(n.g)} to change, so that looks unlikely too.`
      : b === 'tight' ? `. You’d have ${minutes(n.g)} to change, so that’s going to be tight too.`
      : kind === 'fine' || !wrong ? `, which would give you ${aWait(n.g)}${g ? ` and get you to ${g}` : ''}.`
      : `, ${g ? `getting you to ${g}` : `which would give you ${aWait(n.g)}`}.`
    // When the next one is tight or unlikely as well, the first with six minutes or more (John,
    // November 21st 2026, for "unlikely too"; for "tight too" as well is Claude's draft).
    const easy = b === 'fine' ? null : next(n.t.id, 6)
    if (easy) { const en = named(easy.t), ge = gets(easy.t, base, wrong); text += ` The next connection which looks comfortable is the ${en}${easy.t.platform ? ` from platform ${easy.t.platform}` : ''}, which would give you ${aWait(easy.g)}${ge ? ` and get you to ${ge}` : ''}.` }
  } else if (kind !== 'fine') {
    text += ` Trainchecker can’t see a later train to ${to} in the next four hours.` // draft
  }
  // Case 7 (John, November 29th 2026): an earlier train you could now make, which gets there sooner.
  if (planned && !instead && (kind === 'fine' || kind === 'tight') && !early) {
    const ca = reaches(c.t)
    const e = list.find((x) => !x.t.cancelled && x.exp && x.t.id !== mine.id && x.t.id !== c.t.id && x.g >= 3
      && diff(x.t.std, c.t.std) > 0 && ca && reaches(x.t) && diff(reaches(x.t)!, ca) > 0)
    if (e) {
      const eLate = diff(e.t.std, e.exp!) >= 1
      text += ` If you’re quick, you might make the earlier ${say(e.t.std)}${eLate ? `, which is running late and is now expected to leave at ${say(e.exp!)}` : ''}${fromP(e.t)}, getting to ${to} at ${say(reaches(e.t)!)}.`
    }
  }
  if (early && !(gap > 40)) return { kind: 'early', text: text + ' It’s worth checking again nearer the time.' }
  return { kind, text: text + (early ? ' It’s worth checking again nearer the time.' : far) }
}

/** Connections offers every train leaving A in the next two and a half hours (John, November 29th
 *  2026: people plan their connections further ahead), as well as those already on their way. */
export const PLAN_AHEAD = 150
/** The list under hour headings (draft): "On their way", then "6.24 to 7.24pm", "7.24 to 8.24pm",
 *  "8.24 to 8.54pm", each with the trains leaving in it. */
export function byHour<T>(now: string, items: T[], train: (x: T) => { std: string; etd: string | null; unknown?: boolean }, ahead = PLAN_AHEAD): { head: string; items: T[] }[] {
  const leavesAt = (x: T) => { const t = train(x); return isTime(t.etd) ? t.etd : t.std }
  const left = (x: T) => { const t = train(x); return !t.unknown && t.etd !== 'Delayed' && diff(now, leavesAt(x)) < 0 }
  const plus = (m: number) => { const [h, mi] = now.split(':').map(Number); const t = (h * 60 + mi + m) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }
  const out: { head: string; items: T[] }[] = []
  const gone = items.filter(left)
  if (gone.length) out.push({ head: gone.length === 1 ? 'On its way' : 'On their way', items: gone })
  for (let f = 0; f < ahead; f += 60) {
    const t = Math.min(f + 60, ahead)
    const these = items.filter((x) => !left(x) && (() => { const m = diff(now, train(x).std); return f === 0 ? m < t : m >= f && m < t })())
    if (these.length) out.push({ head: rangeSay(t12(plus(f)), t12(plus(t))), items: these })
  }
  return out
}

/** The trains offered in Connections and Exits (John, November 26th 2026, on the train out of Reading:
 *  the first eight were older trains still on their way, so the one just gone couldn't be chosen):
 *  every train that has left A and is still on its way (or got in within the last three minutes,
 *  filtered before this), then the next NEXT_TO_LEAVE to leave, in time order. "Left" as in
 *  whichTrain(): the expected departure (or timetabled) has passed; "Delayed" with no time hasn't. */
export const NEXT_TO_LEAVE = 4
export function shownTrains<T>(now: string, items: T[], train: (x: T) => { std: string; etd: string | null; unknown?: boolean }): T[] {
  const left = (x: T) => { const t = train(x); return !t.unknown && t.etd !== 'Delayed' && diff(now, isTime(t.etd) ? t.etd : t.std) < 0 }
  const next = new Set(items.filter((x) => !left(x)).slice(0, NEXT_TO_LEAVE))
  // Kept in the list's own (timetabled) order.
  return items.filter((x) => left(x) || next.has(x))
}

/** The question above the list of trains you might be on (John, November 22nd 2026): "planning to
 *  take" when none has left A yet, "on" when they all have, both otherwise. A train has left once
 *  its expected departure (or timetabled, when it has no time) has passed; one delayed with no
 *  time given yet hasn't. */
export function whichTrain(now: string, trains: { std: string; etd: string | null; unknown?: boolean }[]): string {
  const left = (t: { std: string; etd: string | null; unknown?: boolean }) => !t.unknown && diff(now, isTime(t.etd) ? t.etd : t.std) < 0
  const n = trains.filter(left).length
  return n === 0 ? 'Which train are you planning to take?' : n === trains.length ? 'Which train are you on?' : 'Which train are you on, or planning to take?'
}
