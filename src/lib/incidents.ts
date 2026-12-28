// "The days ahead" (stage 4; SPEC §8.9): which of National Rail's live incidents (api/days.ts
// reads the feed) affect a journey. Run in the page, which holds the station list; no React, no
// fetching.
//
// The feed names places in words only (no station codes), so matching is done on the stations'
// names. John's rule (O2): only what affects the starting and ending stations, not stations
// between: an incident counts when it names both stations, or names one of them as "to / from
// (/ via)"; one amended train counts only in its own direction. Tested on the feed in stage 4
// (design/incidents-trial-2026-11-17.md).

import { metres, type Positions } from './nearby.ts'
import { shortestLegs, type PnData } from './passesNear.ts'
import { onceSay, rangeSay } from './timesSaid.ts'
import STATIONS from '../data/stations.json' with { type: 'json' }

import type { Days, Incident, Item } from '../../api/days.ts'
export { readIncidents, current, endOfSunday, cleanAdvice, liveItems, type Incident, type Item, type Days } from '../../api/days.ts'

// ---- Station names in National Rail's words ----

/** Lower case, with brackets, "&" and punctuation made into spaces, so "Gillingham (Kent)" in the
 *  feed meets "Gillingham Kent" in the station list. */
export const norm = (s: string) => ` ${s.toLowerCase().replace(/['’]/g, '').replace(/&/g, ' and ').replace(/[()[\],.:;]/g, ' ').replace(/\s+/g, ' ').trim()} `

const strip = (n: string) => n.replace(/\s*\([^)]*\)\s*$/, '').trim()

/** The station list's names, each with the names the feed may use for it: the list's own name
 *  ("Heathrow Terminal 5 (Rail Station Only)"), and without its bracket ("Heathrow Terminal 5", "Sutton",
 *  "Swindon"), when no other station has that shorter name (so "Newport" is never taken for
 *  either Newport). */
function nameTable(extra: [string, string][] = []): [string, string][] {
  const out: [string, string][] = []
  const all = [...(STATIONS as [string, string][]), ...extra]
  const own = new Set(all.map(([, n]) => norm(n)))
  const short = new Map<string, Set<string>>()
  for (const [code, n] of all) {
    out.push([norm(n), code])
    const s = strip(n)
    if (s !== n) { const k = norm(s); if (!short.has(k)) short.set(k, new Set()); short.get(k)!.add(code) }
  }
  for (const [k, codes] of short) if (codes.size === 1 && !own.has(k)) out.push([k, [...codes][0]])
  // Longest first, so "reading west" is found before "reading".
  return out.sort((a, b) => b[0].length - a[0].length)
}
let TABLE = nameTable()
/** Adds names the live board uses that the station list doesn't (the page's headings). */
export function addNames(names: [code: string, name: string][]) { TABLE = nameTable(names) }

/** The stations a piece of text names, in order, each with the words just before it. A longer
 *  name wins, so "Reading West" is never taken for Reading. */
export function stationsIn(t: string): { code: string; at: number; before: string }[] {
  const s = norm(t)
  const taken: boolean[] = new Array(s.length).fill(false)
  const found: { code: string; at: number; end: number }[] = []
  for (const [k, code] of TABLE) {
    let from = 0
    for (;;) {
      const at = s.indexOf(k, from)
      if (at < 0) break
      from = at + 1
      // k starts and ends with a space, so this is a whole-word match; skip what a longer name took.
      if (taken[at + 1] || taken[at + k.length - 2]) continue
      for (let i = at + 1; i < at + k.length - 1; i++) taken[i] = true
      found.push({ code, at, end: at + k.length - 1 })
    }
  }
  found.sort((a, b) => a.at - b.at)
  return found.map((f, i) => {
    // The words before it, back to the previous station that isn't part of a "A / B" list.
    let j = i
    // "at London Charing Cross, London Waterloo East or London Cannon Street" too (the commas are spaces by now).
    while (j > 0 && /^\s*(\/|or)?\s*$/.test(s.slice(found[j - 1].end, found[j].at))) j--
    const before = s.slice(j > 0 ? found[j - 1].end : 0, found[j].at + 1)
    return { code: f.code, at: f.at, before }
  })
}

// ---- Which incidents count for a journey ----

export type Why = 'both' | 'to-from' | 'at' | 'via' | 'train'
const TO_FROM = /\bto \/ from( \/ via)? $|\bto and from $/
const AT = /\b(at|through|in) (the )?$/
const VIA = /\bvia $/

/** Why an incident counts for the journey from A to B (station codes), or null. */
export function matches(inc: Pick<Incident | Item, 'summary'>, from: string, to: string): Why | null {
  const s = stationsIn(inc.summary)
  const has = (c: string) => s.some((x) => x.code === c)
  // One train ("Amended 00:49 London Paddington to Reading service"): only in its own direction,
  // and only when it runs between the two stations.
  const one = inc.summary.match(/^Amended \d\d:\d\d (.+?) to (.+?)( service| on | from |$)/)
  if (one) {
    const a = stationsIn(one[1]).map((x) => x.code), b = stationsIn(one[2]).map((x) => x.code)
    return a.includes(from) && b.includes(to) ? 'train' : null
  }
  if (has(from) && has(to)) return 'both'
  for (const x of s) {
    if (x.code !== from && x.code !== to) continue
    if (TO_FROM.test(x.before)) return 'to-from'
    if (AT.test(x.before)) return 'at'
    if (VIA.test(x.before)) return 'via'
  }
  return null
}

/** One amended train ("Amended 05:31 Bedwyn to London Paddington service …"): its time, and the
 *  stations it runs from and to. */
export function singleTrain(summary: string): { time: string; from: string[]; to: string[] } | null {
  const m = summary.match(/^Amended (\d\d:\d\d) (.+?) to (.+?)( service| on | from |$)/)
  return m ? { time: m[1], from: stationsIn(m[2]).map((x) => x.code), to: stationsIn(m[3]).map((x) => x.code) } : null
}

const words = (i: Pick<Item, 'summary'> & Partial<Pick<Item, 'advice'>> & Partial<Pick<Incident, 'description'>>) => i.advice ?? i.description ?? ''

/** An incident that doesn't count by the rule but may still affect the journey (John, November
 *  17th 2026: say so in a friendly way): it names A or B, though not as the rule needs, and
 *  (November 18th 2026) it could touch this journey's trains: it names no other station, or one
 *  the trains call at between A and B (`route`, from the live board), or its advice has a sentence
 *  about trains between A and B that doesn't say they carry on as normal. So "Reading to
 *  Basingstoke" drops out for Reading to London Paddington, and Southampton to Bournemouth for
 *  Basingstoke to Southampton Central: its advice says "Trains will continue to run between
 *  Reading and Southampton Central", and a sentence like that, naming A or B, means it's left out. One amended train counts when it leaves from A or ends at B and its
 *  advice names the other end ("…will terminate at Reading"). */
export function mayAffect(inc: Pick<Item, 'summary'> & Partial<Pick<Item, 'advice'>> & Partial<Pick<Incident, 'description'>>, from: string, to: string, route?: string[]): boolean {
  if (matches(inc, from, to)) return false
  const one = singleTrain(inc.summary)
  if (one) {
    const other = one.from.includes(from) ? to : one.to.includes(to) ? from : null
    return !!other && stationsIn(text(words(inc))).some((x) => x.code === other)
  }
  const named = stationsIn(inc.summary).map((x) => x.code)
  if (!named.includes(from) && !named.includes(to)) return false
  const others = named.filter((c) => c !== from && c !== to)
  const all = adviceLines(words(inc)).flatMap(sentences)
  // National Rail saying the journey's trains carry on ("Trains will continue to run between Reading
  // and Southampton Central"): not shown.
  const fine = (l: string) => FINE.test(l) && !/reduced|fewer|amended|revised|delay|later|earlier|bus/i.test(l)
  if (all.some((l) => fine(l) && stationsIn(l).some((x) => x.code === from || x.code === to))) return false
  if (!route || !others.length || others.some((c) => route.includes(c))) return true
  return all.some((l) => {
    // "…via Bath Spa (not calling)" passes through without stopping.
    if (ALTERNATIVE.test(l) || FINE.test(l) || /not calling/i.test(l)) return false
    const c = stationsIn(l).map((x) => x.code), i = c.indexOf(from), j = c.indexOf(to)
    return i >= 0 && j >= 0 && (j > i || /\bbetween\b/i.test(l))
  })
}

const FINE = /continue to run|as normal|as usual|not (be )?affected|unaffected|(are|is|remain) available|still run/i

const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ')

/** National Rail's advice as lines of plain text (paragraphs and list items). A sentence ending
 *  "will:" before a list is joined to it ("…service will not call at Taplow or Burnham and
 *  terminate at Ealing Broadway."), as National Rail often writes that way. */
export function adviceLines(advice: string): string[] {
  const out: string[] = []
  for (const [, p, ul] of advice.matchAll(/<p>([\s\S]*?)<\/p>|<[uo]l>([\s\S]*?)<\/[uo]l>/g)) {
    if (p !== undefined) { const t = text(p).trim(); if (t) out.push(t); continue }
    const items = [...ul.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]).trim()).filter(Boolean)
    const last = out[out.length - 1]
    const join = (bits: string[]) => (bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits[bits.length - 1]}` : bits[0])
    if (last && /\bwill:$/i.test(last) && items.length) {
      const bits = items.map((x) => { const f = (sentences(x)[0] ?? x).replace(/[.!?]+$/, ''); return f[0].toLowerCase() + f.slice(1) })
      out[out.length - 1] = `${last.slice(0, -1)} ${join(bits)}.`
    } else if (last && /:$/.test(last) && items.length && items.length <= 3 && items.every((x) => x.length <= 80 && !/[.!?]\s+\S/.test(x))) {
      // A short list after a colon joined on (fresh look 5.3): "The following trains will not call
      // at Burnham or Taplow: the 00:01 London Paddington to Reading, the 00:19 …".
      const bits = items.map((x) => { const f = x.replace(/[.!?]+$/, '').replace(/ (service|services|train)$/i, ''); return /^The\b/.test(f) ? 'the' + f.slice(3) : f })
      out[out.length - 1] = `${last} ${join(bits)}.`
    } else out.push(...items)
  }
  return out
}

/** A line of text as sentences. */
const sentences = (l: string) => l.match(/[^.!?]+(?:[.!?]+(?=\s+[A-Z"“(]|\s*$)|$)/g)?.map((x) => x.trim()).filter(Boolean) ?? []
const ALTERNATIVE = /no extra cost|alternative|you can (use|travel)|tickets? (will be|are|is) (accepted|valid)|metrolink|bee network|london buses|underground/i
const CHANGE = /will not run|will (start|terminate|depart|arrive|run|call|divert|be (diverted|retimed|cancelled|revised|delayed))|will not call|may be (delayed|cancelled|revised)|replace|bus|cancel|delay|divert|retimed|earlier|later/i

/** A short summary above the fold (John, November 18th 2026: option A, National Rail's own
 *  sentences): the advice's first sentence (what and where), then the first sentence that names
 *  this journey's trains (A then B, or "between" them either way round) and says what changes (for one
 *  amended train, the sentence about it),
 *  leaving out ways round it ("you can use … at no extra cost"). At most two sentences. One tidy
 *  (John): "…, and run later than usual throughout" dropped, as it goes without saying. */
export function gist({ advice, summary, end }: Pick<Item, 'advice' | 'summary'> & Partial<Pick<Item, 'end'>>, from: string, to: string, now = new Date()): string[] {
  // A sentence ending in a colon before a longer list (kept in the fold) ends at the colon ("…will
  // run to a temporary timetable, as follows:" → "…timetable."), or, when it only introduces the
  // list ("The following trains …:"), isn't used (fresh look 5.3).
  const all = adviceLines(advice).flatMap(sentences)
    .filter((l) => !(/:$/.test(l) && /\bfollowing\b/i.test(l)))
    .map((l) => l.replace(/,? as follows:$|:$/, '.'))
    .map((l) => sincePast(l, now))
    // A train from A that has already gone today isn't the news any more (John, November 22nd 2026).
    .filter((l, k) => k === 0 || !goneSentence(l, from, end, now))
  if (!all.length) return []
  const out = [all[0]]
  const mine = all.slice(1).filter((l) => {
    if (ALTERNATIVE.test(l)) return false
    const c = stationsIn(l).map((x) => x.code), i = c.indexOf(from), j = c.indexOf(to)
    return i >= 0 && j >= 0 && (j > i || /\bbetween\b/i.test(l))
  })
  // One amended train: the sentence about that train ("The 05:31 Bedwyn to London Paddington will
  // terminate at Reading.").
  const one = singleTrain(summary)
  let second = (one && all.slice(1).find((l) => l.includes(one.time))) || mine.find((l) => CHANGE.test(l)) || mine[0]
  if (second) {
    second = second.replace(/^As a result,?\s+/i, '').replace(/,? and (will )?run (later|earlier) than usual throughout(?=\.$)/i, '')
    out.push(second[0].toUpperCase() + second.slice(1))
  }
  return out.map((x) => slashes(houseStyle(/[.!?]$/.test(x) ? x : x + '.')))
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** Whether "10 August" (no year) is before today: in the year that puts it nearest to now. */
function passed(day: number, month: string, now: Date): boolean {
  const ymd = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(d)
  const y = Number(ymd(now).slice(0, 4)), m = MONTHS.indexOf(month)
  const cands = [y - 1, y, y + 1].map((yy) => new Date(Date.UTC(yy, m, day, 12)))
  const near = cands.sort((a, b) => Math.abs(a.getTime() - now.getTime()) - Math.abs(b.getTime() - now.getTime()))[0]
  return ymd(near) < ymd(now)
}

/** A start date that has passed isn't worth saying (fresh look, John, November 18th 2026): "From
 *  Monday 10 August, train services … will run to a temporary timetable" → "Train services … are
 *  running to a temporary timetable"; "From Monday 9 to Tuesday 17 November, buses will replace
 *  trains" → "Until Tuesday 17 November, buses are replacing trains". Only that sentence, and only
 *  "will run", "will operate" and "will replace" change tense. */
export function sincePast(l: string, now: Date): string {
  const D = `${DAY} (\\d{1,2})(?: (${MONTH}))?(?: \\d{4})?`
  const range = l.match(new RegExp(`^From ${D} (?:to|until) (${DAY} \\d{1,2} (${MONTH})(?: \\d{4})?),?\\s+`))
  const one = l.match(new RegExp(`^From ${D},?\\s+`))
  const tense = (t: string) => t.replace(/\bwill run\b/, 'are running').replace(/\bwill operate\b/, 'are operating').replace(/\bwill replace\b/, 'are replacing')
  if (range && passed(Number(range[1]), range[2] ?? range[4], now)) return `Until ${range[3]}, ${tense(l.slice(range[0].length))}`
  if (one && !range && one[2] && passed(Number(one[1]), one[2], now)) { const r = tense(l.slice(one[0].length)); return r[0].toUpperCase() + r.slice(1) }
  return l
}

const ukDay = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(d)
const ukClock = (d: Date) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d)
/** Whether a train at this time, leaving one of these stations, has already gone from A on the
 *  item's last day (John, November 22nd 2026: drop it once we've passed its time). Only when A is
 *  where it starts: a train that reaches A later may still be to come. */
function trainGone(time: string, starts: string[], from: string, end: string | null | undefined, now: Date): boolean {
  return !!end && starts.includes(from) && ukDay(new Date(end)) === ukDay(now) && ukClock(now) >= time
}
/** One amended train that has already left A today, on the item's last day: not worth showing. */
export function goneSingle(i: Pick<Item, 'summary' | 'end'>, from: string, now = new Date()): boolean {
  const one = singleTrain(i.summary)
  return !!one && trainGone(one.time, one.from, from, i.end, now)
}
/** A sentence about one train from A that has already left today ("The 06:38 London Paddington to
 *  Reading service will not run."), on the item's last day: not used for the summary. */
function goneSentence(l: string, from: string, end: string | null | undefined, now: Date): boolean {
  const m = l.match(/^(?:As a result,?\s+)?The (\d\d:\d\d) (.+?) to /)
  return !!m && trainGone(m[1], stationsIn(m[2]).map((x) => x.code), from, end, now)
}

/** `closes`: the ids of items that close a line this journey is on without naming it (whyNone()), counted too. */
export type DaysJourney = { fromCrs: string; toCrs: string; from: string; to: string; route?: string[]; closes?: string[] }

/** Single trains very early or late (before 7am, or from 10pm), grouped as one entry when there
 *  are two or more (John, November 18th 2026). */
export const earlyOrLate = (i: Pick<Item, 'summary'>) => {
  const t = singleTrain(i.summary)
  if (!t) return false
  const h = Number(t.time.slice(0, 2))
  return h < 7 || h >= 22
}

/** How many entries a list shows: two or more single services very early or late make one. */
export function entries(items: Pick<Item, 'summary'>[]): number {
  const singles = items.filter(earlyOrLate).length
  return items.length - (singles >= 2 ? singles - 1 : 0)
}

/** The house number rule (one to nine in words) in National Rail's sentences, where a number
 *  counts something: "closing 2 out of 4 lines" → "closing two out of four lines" (John, November
 *  18th 2026). Times, dates, platforms and bus routes keep their digits. */
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
export function wordNumbers(t: string): string {
  return t.replace(/\b([1-9])(?= out of \d)/g, (_, d) => NUM[+d])
    .replace(/(\bout of )([1-9])\b/g, (_, a, d) => a + NUM[+d])
    .replace(/\b([1-9]) (lines?|tracks?|trains?|services?|minutes?|hours?|stations?|coaches|carriages|platforms?|stops?|days?|nights?|weeks?)\b/g, (_, d, w) => `${NUM[+d]} ${w}`)
}

/** The journey's items: those that count (disruption first, then planned work by date), and those
 *  that may affect it, with the stations they involve. */
export function forJourney(d0: Days, p: DaysJourney, now = new Date()) {
  addNames([[p.fromCrs, p.from], [p.toCrs, p.to]])
  // One amended train that has already left A today drops out (John, November 22nd 2026).
  const d = { ...d0, items: d0.items.filter((i) => !goneSingle(i, p.fromCrs, now)) }
  const byStart = (a: Item, b: Item) => (a.planned === b.planned ? (a.start ?? '').localeCompare(b.start ?? '') : a.planned ? 1 : -1)
  const along = (i: Item) => !!p.closes?.includes(i.id)
  const counted = d.items.filter((i) => along(i) || matches(i, p.fromCrs, p.toCrs)).sort(byStart)
  const may = d.items.filter((i) => !along(i) && mayAffect(i, p.fromCrs, p.toCrs, p.route)).sort(byStart)
  const codes = new Set(may.flatMap((i) => stationsIn(i.summary).map((x) => x.code)))
  const involved = [codes.has(p.fromCrs) && p.from, codes.has(p.toCrs) && p.to].filter((x): x is string => !!x)
  return { now: counted.filter((i) => !i.planned), planned: counted.filter((i) => i.planned), may, involved }
}

/** Whether an item counted for the journey closes the line today, for the verdict (SPEC §7 answer
 *  4; John, November 18th 2026): applying now, saying buses replace the trains or there are no
 *  trains, and not only at some hours ("late night", "before 06:30"). 'buses', 'none' or null. */
export function closedNow(items: Item[], now: Date): 'buses' | 'none' | null {
  return closedByHeadline(items, now)?.how ?? null
}

const applies = (i: Item, now: Date) => !(i.start && new Date(i.start) > now) && !(i.end && new Date(i.end) < now)
const SOME_HOURS = /late night|early morning|very early|evening|overnight|morning|night|before \d|after \d|from \d\d:\d\d|until \d\d:\d\d/i

function closedByHeadline(items: Item[], now: Date): { how: 'buses' | 'none'; item: Item } | null {
  for (const item of items) {
    const s = item.summary
    if (!applies(item, now) || SOME_HOURS.test(s)) continue
    if (/\b(buses|coaches|taxis) replace (all )?trains\b/i.test(s)) return { how: 'buses', item }
    if (/\bno\b[^.]{0,40}\btrains\b/i.test(s)) return { how: 'none', item }
  }
  return null
}

/** Why there's no direct train on the boards (December 28th 2026: Reading to London Paddington, closed for a week, whose
 *  headline says only "major engineering work at London Paddington"). Only asked when the boards have none:
 *  1. 'buses' or 'none': the headline says so (closedNow), or, when no train ran in the last two hours either (`empty`),
 *     a sentence of the advice that applies today says so of trains between these two stations;
 *  2. 'maybe' (only when `empty`): the advice closes something today, but doesn't name both stations, as for Twyford to
 *     London Paddington. We can't tell whether this journey ever has a direct train, so the page says "may be". */
export type Closure = { how: 'buses' | 'none' | 'maybe'; item: Item }
export function closure(items: Item[], from: string, to: string, now: Date, empty: boolean): Closure | null {
  const head = closedByHeadline(items, now)
  if (head || !empty) return head
  const live = items.filter((i) => applies(i, now) && !SOME_HOURS.test(i.summary) && !singleTrain(i.summary))
  for (const item of live) for (const l of todaysAdvice(item.advice, now).flatMap((b) => sentences(b.text))) {
    if (/\d\d:\d\d|\blate\b|\bearly\b/i.test(l)) continue
    const how = /\b(buses|coaches|taxis) (will |are )?(replace|replacing)\b/i.test(l) ? 'buses' : NOT_RUNNING.test(l) ? 'none' : null
    if (how && between(l, from, to)) return { how, item }
  }
  const item = live.find((i) => todaysAdvice(i.advice, now).some((b) => CLOSES.test(b.text)))
  return item ? { how: 'maybe', item } : null
}
const NOT_RUNNING = /\b(trains|services) (will not|won['’]t|cannot|can['’]t|are not|are unable to) (run|be running|running)\b|\bno (?:[\w-]+ ){0,4}(trains|services) (will|can|are) (be )?run/i
const CLOSES = new RegExp(`closing all lines|\\b(buses|coaches) (will |are )?(replace|replacing)\\b|${NOT_RUNNING.source}`, 'i')

/** Whether a sentence is about "between A and B", either way round, with no other station in between. */
function between(l: string, from: string, to: string): boolean {
  const s = norm(l), st = stationsIn(l)
  return st.some((x, i) => {
    const y = st[i + 1]
    return !!y && /\bbetween $/.test(x.before) && ((x.code === from && y.code === to) || (x.code === to && y.code === from)) && / and /.test(s.slice(x.at, y.at + 1))
  })
}

// ---- Stations along a closed line (John, December 28th 2026: Marylebone to Aylesbury) ----

/** The stations along the line a sentence says is closed: "between London Marylebone and Aylesbury Vale Parkway via
 *  Amersham" → Harrow-on-the-Hill … Aylesbury, by the network behind Fact of the Journey (England). Null when it has
 *  no way between them, or only a long way round (a missing link: Corkickle to Whitehaven went by Carlisle). */
export function closedLineOf(l: string, d: PnData, pos: Positions): string[] | null {
  const st = stationsIn(l)
  const k = st.findIndex((x, i) => /\bbetween $/.test(x.before) && !!st[i + 1])
  if (k < 0 || !/ and /.test(norm(l).slice(st[k].at, st[k + 1].at + 1))) return null
  const [x, y, v] = [st[k].code, st[k + 1].code, st[k + 2] && VIA.test(st[k + 2].before) ? st[k + 2].code : null]
  const calls = v ? [x, v, y] : [x, y]
  const line = [x]
  for (let i = 0; i + 1 < calls.length; i++) {
    const legs = shortestLegs(d, calls[i], calls[i + 1])
    const straight = apart(pos, calls[i], calls[i + 1])
    const along = legs.reduce((n, g) => n + (apart(pos, g.from, g.to) ?? Infinity), 0)
    if (!legs.length || straight === null || along > straight * 1.6 + 2000) return null
    line.push(...legs.map((g) => g.to))
  }
  return line
}

/** The items closing a line today that both A and B are on. Sure ('none' or 'buses') when trains, or all of them, don't
 *  run between two stations with A and B between; 'maybe' when a route is named ("via Amersham"), as trains may go
 *  another way, or only some trains are, or it's only "closing all lines". */
function alongClosed(items: Item[], from: string, to: string, now: Date, d: PnData, pos: Positions): Closure[] {
  const out: Closure[] = []
  for (const item of items) {
    if (!applies(item, now) || SOME_HOURS.test(item.summary) || singleTrain(item.summary)) continue
    let how: Closure['how'] | null = null
    const head = closedByHeadline([item], now)?.how
    const said = [...(head ? [{ l: item.summary, how: head }] : []), ...todaysAdvice(item.advice, now).flatMap((b) => sentences(b.text))
      .filter((l) => CLOSES.test(l) && !/\d\d:\d\d|\blate\b|\bearly\b/i.test(l))
      .map((l) => ({ l, how: /\b(buses|coaches) (will |are )?(replace|replacing)\b/i.test(l) ? 'buses' as const : NOT_RUNNING.test(l) ? 'none' as const : 'maybe' as const }))]
    for (const s of said) {
      const line = closedLineOf(s.l, d, pos)
      if (!line?.includes(from) || !line.includes(to)) continue
      const sure = s.how !== 'maybe' && !/\bvia\b|long.distance|\blocal\b|\bfast\b|\bdirect\b/i.test(s.l)
      if (sure) { how = s.how; break }
      how = 'maybe'
    }
    if (how) out.push({ how, item })
  }
  return out
}

/** Why no direct train is on the boards from A to B, as closure() above, then by the line A and B are on when it isn't
 *  named; and the journey with those items counted, for The days ahead. `net` null: the network couldn't be had. */
export function whyNone(days: Days, p: DaysJourney, empty: boolean, net: { d: PnData; pos: Positions } | null): { shut: Closure | null; journey: DaysJourney } {
  const now = new Date(days.taken), j = forJourney(days, p, now)
  const named = closure([...j.now, ...j.planned], p.fromCrs, p.toCrs, now, empty)
  const along = net ? alongClosed(days.items, p.fromCrs, p.toCrs, now, net.d, net.pos) : []
  // A round-up ("Major engineering work during Christmas and New Year") may say so too: listed only when nothing else is.
  const names = (c: Closure) => stationsIn(c.item.summary).length > 0
  const listed = along.some(names) || named ? along.filter(names) : along
  const journey = listed.length ? { ...p, closes: listed.map((c) => c.item.id) } : p
  if (!empty || (named && named.how !== 'maybe')) return { shut: named, journey }
  const sure = along.filter((c) => c.how !== 'maybe'), own = sure.find(names) ?? sure[0]
  // Said only in a round-up: the work's own notice, when the journey has one, is still the one to show.
  if (own && named && !names(own)) return { shut: { how: own.how, item: named.item }, journey }
  return { shut: own ?? named ?? along[0] ?? null, journey }
}

// ---- The parts of National Rail's advice that apply today ----

type Block = { text: string; items: string[] }
// A heading of one company's part, which ends the dates above it ("Local trains:" doesn't).
const COMPANY = /railway|elizabeth|express|\brail\b|northern|southern|southeastern|thameslink|c2c|avanti|crosscountry|lner|lumo|hull trains|transpennine|overground|scotrail|merseyrail|anglia|information|advice|ticket/i

/** The advice's paragraphs, each with the list after it, leaving out those that are only for other days: under a heading
 *  of dates ("Thursday 31 December and Friday 1 January:"), or opening with them ("On Saturday 30 and Sunday 31 January, …"). */
export function todaysAdvice(advice: string, now: Date): Block[] {
  const out: Block[] = []
  let on = true, last: Block | null = null
  for (const [, p, ul] of advice.matchAll(/<p>([\s\S]*?)<\/p>|<[uo]l>([\s\S]*?)<\/[uo]l>/g)) {
    if (ul !== undefined) {
      last?.items.push(...[...ul.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]).trim()).filter(Boolean))
      continue
    }
    const t = text(p).trim()
    last = null
    if (!t) continue
    if (/:$/.test(t) && t.length < 90) {
      const d = onDates(t, now)
      if (d !== null && DATES_ONLY.test(t)) { on = d; continue }
      if (COMPANY.test(t)) on = true
    }
    const lead = t.match(/^(?:On|From|Until|Between) [^,]*,/)
    if (!on || (lead && onDates(lead[0], now) === false)) continue
    last = { text: t, items: [] }
    out.push(last)
  }
  return out
}

const DAY_MONTHS = '(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?(?: \\d{1,2}(?!:))?(?: (?:January|February|March|April|May|June|July|August|September|October|November|December))?(?: \\d{4})?'
const DATES_ONLY = new RegExp(`^(?:(?:On|From|Until|Between) )?${DAY_MONTHS}(?:(?:,| to| and| until|,? and)? ${DAY_MONTHS})*:$`, 'i')

/** Whether the days named ("Sunday 27 December to Wednesday 30 December", "Saturday 2 and Sunday 3 January", "Sunday",
 *  "Mondays to Fridays") include today; null when none are named. */
export function onDates(t: string, now: Date): boolean | null {
  const NAMES = ['Sun', 'Mon', 'Tues', 'Wednes', 'Thurs', 'Fri', 'Satur']
  const found = [...t.matchAll(/\b(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?\b(?: (\d{1,2})(?!:))?(?: (January|February|March|April|May|June|July|August|September|October|November|December))?/g)]
  if (!found.length) return null
  const today = ukDay(now), wd = new Date(`${today}T12:00:00Z`).getUTCDay()
  const toNext = (i: number) => i + 1 < found.length && /^(?: \d{4})?,? (to|until) $/.test(t.slice(found[i].index + found[i][0].length, found[i + 1].index))
  // The month said once, after the last of them ("Saturday 2 and Sunday 3 January").
  const date = (i: number): string | null => {
    const d = Number(found[i][2]), m = found.slice(i).find((x) => x[3])?.[3] ?? [...found].reverse().find((x) => x[3])?.[3]
    if (!d || !m) return null
    const y = Number(today.slice(0, 4))
    return [y - 1, y, y + 1].map((yy) => new Date(Date.UTC(yy, MONTHS.indexOf(m), d, 12)))
      .sort((a, b) => Math.abs(a.getTime() - now.getTime()) - Math.abs(b.getTime() - now.getTime()))[0].toISOString().slice(0, 10)
  }
  for (let i = 0; i < found.length; i++) {
    const a = date(i), n = NAMES.indexOf(found[i][1])
    if (toNext(i)) {
      const b = date(i + 1), k = NAMES.indexOf(found[i + 1][1])
      if (a && b ? a <= today && today <= b : (wd - n + 7) % 7 <= (k - n + 7) % 7) return true
      i++
    } else if (a && found.length === 1 && /^From\b/i.test(t)) return a <= today
    else if (a && found.length === 1 && /^Until\b/i.test(t)) return today <= a
    else if (a ? a === today : wd === n) return true
  }
  return false
}

// ---- Other ways to go, from National Rail's advice ----

export type Way = { text: string; link: { from: string; to: string } | null }
const ACCEPTS = /at no extra cost|ticket acceptance|tickets? (will be|are|is) (accepted|valid)/i
const NOT_TRAIN = /underground|\bbus(es)?\b|metrolink|\btrams?\b|metro\b/i

const apart = (p: Positions, a: string, b: string) => (p[a] && p[b] ? metres(p[a], p[b]) : null)

/** When a journey's trains aren't running: where National Rail says its tickets are accepted, and its replacement buses,
 *  in its own words, today only, naming one of the journey's ends (or, for the buses, a place those trains reach), and
 *  only those that get nearer to the other end (not Lewisham to Dartford for Charing Cross to Lewisham). At most three buses.
 *  Another company's trains from A (or to B) come with the journey to look up: "South Western Railway between Reading
 *  and London Waterloo" → Reading to London Waterloo. */
export function waysRound(item: Item, from: string, to: string, now: Date, pos: Positions): { tickets: Way[]; buses: string[] } {
  const tickets: Way[] = [], buses: string[] = []
  const say = (t: string) => slashes(houseStyle(t.trim()))
  // Places on the way: from A (heading for B), and back from B (heading for A).
  const sides = [{ goal: to, reach: new Set([from]) }, { goal: from, reach: new Set([to]) }]
  /** The hop a list of stations makes: from a place already reached to another one nearer the goal. */
  const hop = (codes: string[]) => {
    for (const side of sides) for (const c of codes) {
      if (!side.reach.has(c)) continue
      const here = apart(pos, c, side.goal)
      const next = codes.find((x) => { const d = apart(pos, x, side.goal); return x !== c && d !== null && here !== null && d < here })
      if (next) return { side, next }
    }
    return null
  }
  const blocks = todaysAdvice(item.advice, now)
  const add = (t: string) => {
    const codes = [...new Set(stationsIn(t).map((x) => x.code))]
    if (!/\bbetween\b/i.test(t) || !(codes.includes(from) || codes.includes(to))) return
    const h = hop(codes)
    // A place that isn't a National Rail station (Baker Street) can't be measured: kept, in words only.
    if (!h && codes.length > 1) return
    const w = say(t.replace(/[.\s]+$/, ''))
    if (tickets.some((x) => x.text === w)) return
    const trains = h && codes.length === 2 && !codes.every((c) => c === from || c === to) && !NOT_TRAIN.test(t)
    tickets.push({ text: w, link: !trains ? null : h.side.goal === to ? { from, to: h.next } : { from: h.next, to } })
    if (h && trains) h.side.reach.add(h.next)
  }
  for (const b of blocks) {
    if (b.items.length && ACCEPTS.test(b.text)) { b.items.forEach(add); continue }
    for (const l of sentences(b.text)) {
      const m = l.match(/at no extra cost on (?:the )?(.+)$/i)
      if (m && !/following/i.test(m[1])) add(m[1])
    }
  }
  const seen = new Set<string>()
  for (const b of blocks) {
    const lines = /\bbuses\b/i.test(b.text) && /\bbetween:$/.test(b.text) ? b.items.map((x) => `${b.text.slice(0, -1)} ${x}`) : sentences(b.text)
    for (const l of lines) {
      const codes = [...new Set(stationsIn(l).map((x) => x.code))], k = [...codes].sort().join()
      if (!/^(rail |accessible )*(replacement )?buses (will|are)\b.*\bbetween\b/i.test(l) || /peak|\d\d:\d\d/i.test(l)) continue
      if (codes.length > 3 || seen.has(k) || !hop(codes) || buses.length === 3) continue
      seen.add(k)
      buses.push(say(/[.!?]$/.test(l) ? l : `${l}.`))
    }
  }
  return { tickets, buses }
}

// ---- National Rail's summaries in the house style (John, November 18th 2026) ----

const DAY = '(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day'
const MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December)'
const DATE = `${DAY} \\d{1,2}(?: ${MONTH})?(?: \\d{4})?`
const ordinal = (d: number) => d + (d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th')
const clock12 = (h: number, m: number) => (m === 0 && h === 12 ? 'midday' : m === 0 && h === 0 ? 'midnight' : `${h % 12 || 12}${m ? '.' + String(m).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`)

/** Two or more times together (John, November 26th 2026): a list says "am" or "pm" once, at the
 *  start ("8.25am, 9.25 and 10.25"); a range once, at the end ("between 9.10 and 11.30am"). A range is
 *  "between … and", "from … to/until", or two times joined by "to" or "until". */
const T24 = '(?:[01]\\d|2[0-3]):[0-5]\\d'
const CHAIN = new RegExp(`(\\b(?:between|from)(?: approximately)? )?\\b(${T24}(?:(?:, | and | or | & | to | until )${T24})+)\\b`, 'gi')
const to12 = (t: string) => clock12(+t.slice(0, 2), +t.slice(3, 5))
function chainSay(_: string, lead: string | undefined, chain: string): string {
  const bits = chain.split(/(, | and | or | & | to | until )/)
  const times = bits.filter((_, i) => i % 2 === 0).map(to12)
  const sep = bits[1]
  if (times.length === 2 && (sep === ' to ' || sep === ' until ' || (lead && sep === ' and '))) return `${lead ?? ''}${rangeSay(times[0], times[1], sep)}`
  const say = onceSay()
  return `${lead ?? ''}${bits.map((b, i) => (i % 2 === 0 ? say(times[i / 2]) : b)).join('')}`
}

/** A summary as the page shows it (matching always uses National Rail's own words):
 *  1. the date at the end dropped, as the line above says when ("…on Sunday 22 November",
 *     "…from Monday 16 to Thursday 19 November"), but "until further notice" kept;
 *  2. other dates in house style ("Wednesday November 18th"), times too ("5.31am");
 *  3. National Rail's slashes as words: "to / from / via" → "to, from and through", "to / from" →
 *     "to and from", other lists "A, B or C";
 *  4. numbers one to nine in words where they count something. */
export function plainSummary(summary: string): string {
  let s = summary.trim()
  s = s.replace(new RegExp(`\\s+from ${DATE}(?: ${MONTH})?(?: \\d{4})? until further notice$`), ' until further notice')
  // Not after a time ("…to 04:40 on Monday 23 November"), where the date belongs to the time.
  const cut = s.replace(new RegExp(`\\s+(?:on|from|between) ${DATE}(?:,? (?:and|to|until) ${DATE})*$`), '')
  if (!/\d\d:\d\d$/.test(cut)) s = cut
  return slashes(houseStyle(s))
}

/** National Rail's slashes as words, in the summaries and their two sentences (fresh look 5.2):
 *  "to / from / via" → "to, from and through", "to / from" → "to and from", other lists "A, B or C". */
export function slashes(s: string): string {
  s = s.replace(/\bto \/ from \/ via\b/g, 'to, from and through').replace(/\bto \/ from\b/g, 'to and from')
  // Other "A / B / C" lists, a word or name either side.
  return s.replace(/((?:[^\s/][^/]*?)(?: \/ [^/]+?)+)(?=$| (?:on|from|via|between|and|until|expected|before|after|service|services|trains?)\b|[,:.])/g, (m) => {
    const parts = m.split(' / ')
    return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} or ${parts[parts.length - 1]}` : m
  })
}

/** Dates, times and numbers in National Rail's words in the house style: "Wednesday 18 November"
 *  → "Wednesday November 18th", "06:39" → "6.39am", "2 out of 4" → "two out of four". */
export function houseStyle(t: string): string {
  return wordNumbers(t
    // A range with the month once: "Monday 9 to Tuesday 17 November" → "Monday November 9th to
    // Tuesday November 17th" (fresh look 5.2).
    .replace(new RegExp(`\\b(${DAY}) (\\d{1,2}) (to|and|until) (${DAY}) (\\d{1,2}) (${MONTH})`, 'g'), (_, d1, n1, w, d2, n2, m) => `${d1} ${n1} ${m} ${w} ${d2} ${n2} ${m}`)
    .replace(new RegExp(`\\b(${DAY}) (\\d{1,2}) (${MONTH})(?: (\\d{4}))?`, 'g'), (_, d, n, m, y) => `${d} ${m} ${ordinal(+n)}${y ? ' ' + y : ''}`)
    .replace(CHAIN, chainSay)
    .replace(/\b([01]\d|2[0-3]):([0-5]\d)\b/g, (_, h, m) => clock12(+h, +m)))
}
