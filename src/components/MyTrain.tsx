// "My train" and "Tracking someone's train" (John, December 4th 2026; design/my-train/README.md): two of the journey's three
// views. Each asks once which train, then everything is about that train: a panel like a station display (when it's
// expected in, the platform, where it is), then, for your own train, the way out, a connection, a message home and the
// Fact of the Journey for the stretch ahead; for someone else's, where to wait, its own page and the arrivals board.
// Reuses the follow page's sentences (lib/follow.ts) and the sections' own code with the train given (`fixed`).
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react'
import { clock, diff, type Analysis } from '../lib/analyse.ts'
import { byHour, mineOf, whichTrain } from '../lib/connection.ts'
import { followFor, followHash, ukDay } from '../lib/follow.ts'
import { AFTER_ARRIVAL, MY_TRAIN_AHEAD, bigTime, closedLine, leaveLine, noneToChoose } from '../lib/myTrain.ts'
import { placeName } from '../lib/passesNear.ts'
import { dateShort, kindOf, num, rangeSay, t12, verdict } from '../lib/sentences.ts'
import { boardImage, deliverImage, isTouch } from '../lib/share.ts'
import { CheckAgain, type Again } from './CheckAgain.tsx'
import { Connection } from './Connection.tsx'
import type { DaysState } from './DaysAhead.tsx'
import { Exits } from './Exits.tsx'
import { FindMyTrain } from './FindMyTrain.tsx'
import { Icon } from './Icon.tsx'
import { MessageHome } from './MessageHome.tsx'
import { FactCard, QuoteCard } from './Tail.tsx'
import { Arrivals } from './JourneyView.tsx'
import { stationLine, type ExitsTable } from '../lib/exits.ts'

/** `mode`: "train", the train you're on; "track", someone else's train (the arrivals at B as the list). `top`: the time and
 *  Check again, shown until a train is chosen (the panel has its own after). `closed`: the line closed today, with
 *  `toAdvice` to show National Rail's advice in All trains. */
export function MyTrain({ a, days, again, mode, mineId, setMineId, top, closed, toAdvice }: {
  a: Analysis; days: DaysState; again: Again; mode: 'train' | 'track'; mineId: string | null; setMineId: (id: string | null) => void
  top: ReactNode; closed: 'buses' | 'none' | null; toAdvice: () => void
}) {
  const meet = mode === 'track'
  const [near, setNear] = useState<string[]>([])
  const [only, setOnly] = useState<string[] | null>(null)
  const [table, setTable] = useState<ExitsTable | null>(null)
  useEffect(() => {
    if (!meet) return
    let current = true
    import('../data/exits.json').then((m) => current && setTable(m.default as unknown as ExitsTable), () => {})
    return () => { current = false }
  }, [meet])
  const exits = table?.[a.toCrs]
  const all = useMemo(() => {
    if (meet) {
      // The arrivals at B from A (the arrival board, else the departures), not yet in or in within three minutes, in the next
      // three hours, in the order they're expected.
      // A train chosen from All trains's boards (John, December 16th 2026) may not be on B's arrival board yet (it looks two
      // hours ahead): then it comes from A's departures, with no platform, as that one would be A's.
      const dep = [...a.past, ...a.ahead]
      const extra = a.arr && mineId && !a.arr.some((s) => s.id.slice(0, 8) === mineId) ? dep.filter((s) => s.id.slice(0, 8) === mineId).map((s) => ({ ...s, platform: null })) : []
      const src = a.arr ? [...a.arr, ...extra] : dep
      return src.filter((s) => !s.cancelled && s.sta).map((s) => ({ s, m: mineOf(s) }))
        .filter(({ m, s }) => { const t = m.exp ?? s.sta!; return diff(a.now, t) >= (m.id === mineId ? -AFTER_ARRIVAL : -3) && (m.id === mineId || diff(a.now, t) <= 180) })
        .sort((x, y) => diff(y.m.exp ?? y.s.sta!, x.m.exp ?? x.s.sta!))
    }
    // Every train on its way, and every one leaving in the next three hours: people plan ahead (John, December 5th 2026;
    // Exits and Message home show only the next four to leave).
    // A train chosen from All trains's boards stays, though it leaves more than three hours ahead (John, December 16th 2026).
    return [...a.past, ...a.ahead].filter((s) => !s.cancelled && s.sta && (s.rel <= MY_TRAIN_AHEAD || s.id.slice(0, 8) === mineId)).map((s) => ({ s, m: mineOf(s) }))
      .filter(({ m, s }) => (m.exp ? diff(a.now, m.exp) >= (m.id === mineId ? -AFTER_ARRIVAL : -3) : s.rel >= -120))
  }, [a, meet, mineId])
  const mines = useMemo(() => (meet ? all : only ? all.filter(({ s }) => only.includes(s.id)).slice(0, 8) : all), [all, only, meet])
  const pick = all.find(({ m }) => m.id === mineId)
  // The chosen train stays in the list until 30 minutes after it gets in; after that, or once it's gone from the boards,
  // it's forgotten (John, December 4th 2026).
  const lost = !!mineId && !pick
  useEffect(() => { if (lost) setMineId(null) }, [lost, setMineId])
  const kind = kindOf(a, all.map(({ s }) => s))
  // In Tracking, only "Elizabeth Line" and "slower" are said; a fast train is the usual one (John, December 16th 2026).
  const slowOrEl = (k: string) => k.replace(/^Fast( · )?/, '') ? `, ${k.replace(/^Fast( · )?/, '').replace(/^Slower/, 'slower')}` : ''

  if (!pick) {
    const found = all.filter(({ s }) => near.includes(s.id))
    const rest = mines.filter(({ s }) => !near.includes(s.id))
    const row = ({ s, m }: (typeof all)[number]) => (
      <button key={m.id} type="button" className={`cmine${near.includes(s.id) ? ' near' : ''}`} onClick={() => setMineId(m.id)}>
        {meet ? <>
          {/* "The 5.47pm arrival · platform 11" (John, December 4th 2026). */}
          The <b>{m.exp ? t12(m.exp) : '?'}</b> {m.arrived ? 'arrival, now in' : 'arrival'}{a.arr && s.platform && <span className="ckind">{'· '}platform {s.platform}</span>}
          <span className="muted small">the {t12(s.std)} from {a.from}{slowOrEl(kind(s))}{!m.exp ? ', delayed, no time given yet' : m.lateBy >= 2 && !m.arrived ? `, running ${num(m.lateBy)} minutes late` : ''}</span>
        </> : <>
        <b>{t12(s.std)}</b> from {a.from}{kind(s) && <span className="ckind">{'· '}{kind(s)}</span>}
        <span className="muted small">{!m.exp ? 'delayed, no time given yet' : m.arrived ? `got in at ${t12(m.exp)}` : m.lateBy >= 1 ? `now expected into ${a.to} at ${t12(m.exp)}` : `expected into ${a.to} at ${t12(m.exp)}`}</span>
        </>}
      </button>
    )
    // The line closed today, or the last train gone with none still to choose (John, December 4th 2026).
    const closedNote = closed && <p><b>Be prepared:</b> {closedLine(closed, a.from, a.to)} Their advice is <a href="#days-ahead" onClick={(e) => { e.preventDefault(); toAdvice() }}>here</a>.</p>
    if (!all.length) {
      const gone = a.lastGone ? verdict(a).lines[0]?.text : null
      return (
        <>
          {top}
          <section className="card sec block mt-ask">
            {closedNote}
            {!closed && <p>{noneToChoose(mode, a)}</p>}
            {!closed && gone && <p>{gone}</p>}
          </section>
          {meet && <Arrivals a={a} title="Arrivals board" />}
          <QuoteCard />
        </>
      )
    }
    const ask = (
      <section className="card sec block mt-ask exits">
        {closedNote}
        <h3>{meet ? `Which train to ${a.to} are you tracking?` : whichTrain(a.now, mines.map(({ s }) => s))}</h3>
        <p className="muted">{meet ? `The trains from ${a.from} due in the next three hours. Choose one, and everything below will be about that train.` : 'Choose it once, and everything below will be about that train.'}</p>
        {!meet && <FindMyTrain a={a} trains={all.map(({ s }) => s)} onFound={(p, ids, show) => {
          setNear(ids); setOnly(show)
          const m = all.find(({ s }) => s.id === p)?.m
          if (m) setMineId(m.id)
        }} />}
        {found.length > 0 && <div className="cmines">{found.map(row)}</div>}
        {found.length > 0 && rest.length > 0 && <p className="small muted cor">Or choose another</p>}
        {(() => {
          // Under hour headings, as Connections, when there's more than one group to tell apart.
          // Tracking: every train due in the three hours, under hour headings by when it's due in (fresh look 2.4, December
          // 16th 2026; it showed only the first 12, about an hour on a busy line).
          const groups = only ? [] : meet ? byArrival(a.now, rest) : byHour(a.now, rest, ({ s }) => s, MY_TRAIN_AHEAD)
          if (groups.length < 2) return <div className="cmines">{rest.map(row)}</div>
          return groups.map((g) => (
            <Fragment key={g.head}>
              <p className="small muted chour">{g.head}</p>
              <div className="cmines">{g.items.map(row)}</div>
            </Fragment>
          ))
        })()}
      </section>
    )
    return <>{top}{ask}{meet && <Arrivals a={a} title="Arrivals board" />}<QuoteCard /></>
  }

  const s = pick.s
  const f = followFor(a, { from: a.fromCrs, to: a.toCrs, std: s.std, id: s.id.slice(0, 8), date: ukDay(new Date(a.taken)) }, ukDay(new Date(a.taken)))
  const l = f.line
  // The stops, for the line along the panel, and which have been passed.
  const calls = s.calls ?? []
  const passed = calls.map((c) => c[3] === 1).lastIndexOf(true)
  const left = f.state === 'onway' || f.state === 'arrived'
  const stops = [{ name: a.from, done: left }, ...calls.map((c, i) => ({ name: placeName(c[0]), done: i <= passed })), { name: a.to, done: f.state === 'arrived' }]
  // Where the train sits: between the last stop passed and the next (half way, as nothing finer is known).
  const at = f.state === 'arrived' ? stops.length - 1 : left ? passed + 1.5 : 0
  const pct = (at / (stops.length - 1)) * 100
  const status = !l ? '' : l.arrived ? (l.late === 'got in' ? 'Arrived' : l.late.replace(/^got in/, 'Arrived')) : l.late === 'on time' ? 'On time' : l.late.charAt(0).toUpperCase() + l.late.slice(1)
  const where = f.state === 'onway' && calls.length ? `Between ${stops[passed + 1]?.name ?? a.from} and ${stops[passed + 2]?.name ?? a.to}` : f.state === 'waiting' || f.state === 'delayed' ? `Not left ${a.from} yet` : f.state === 'arrived' ? '' : `On its way to ${a.to}`
  // The Fact of the Journey, for the stretch still ahead of the train.
  const nextCode = left && passed + 1 < calls.length ? calls[passed + 1][0] : null
  const factFrom = f.state === 'onway' ? (passed >= 0 ? calls[passed][0] : a.fromCrs) : a.fromCrs
  const factStops = calls.slice(passed + 1).map((c) => c[0])

  // Where and when it leaves A, from A's departure board: in Tracking the train comes from B's arrival board, whose
  // platform is B's (John, December 15th 2026: platform 9 at Reading shown for Paddington's platform 1).
  const atA = meet ? [...a.past, ...a.ahead].find((d) => d.id.slice(0, 8) === s.id.slice(0, 8)) ?? null : s
  const depPlat = atA?.platform ?? null
  const dep = f.state === 'waiting' || f.state === 'delayed' ? leaveLine(atA ?? s) : null
  const head = (
    <section className={`mt-board tone-${f.tone}`} aria-label="My train">
      <div className="mt-top">
        <span className="mt-kick"><Icon name="train" /> {meet ? 'The train you’re tracking' : 'My train'}</span>
        <button type="button" className="mt-change" onClick={() => setMineId(null)}>Not this train?</button>
      </div>
      <p className="mt-name">The {t12(s.std)} from {a.from}{kind(s) && <span> · {kind(s)}</span>}</p>
      {/* The labels on one line, the time and the platform on the next, lined up (John, December 4th 2026). */}
      {/* Before it leaves, where and when it leaves too, so the arrival platform isn't mistaken for the one to go to
          (John, December 5th 2026). */}
      {dep && <div className="mt-main mt-dep">
        <span className="mt-label">Expected to leave {a.from}</span>
        <span className="mt-label mt-r">Platform</span>
        <span className="mt-time">{dep.exp ? bigTime(dep.exp, s.std) : '?'}</span>
        <span className={depPlat ? 'mt-platnum' : 'mt-platnum none'}>{depPlat ?? 'not yet'}</span>
        <span className={`mt-status${dep.status === 'On time' ? '' : ' off'}`}>{dep.status}</span>
      </div>}
      <div className={`mt-main${l && (l.platform || l.noPlat) ? '' : ' one'}`}>
        <span className="mt-label">{l?.arrived ? 'Got into' : 'Expected into'} {a.to}</span>
        {l && (l.platform || l.noPlat) && <span className="mt-label mt-r">Platform</span>}
        <span className="mt-time">{l?.exp ? bigTime(l.exp, s.std) : '?'}</span>
        {l && (l.platform || l.noPlat) && <span className={l.platform ? 'mt-platnum' : 'mt-platnum none'}>{l.platform ?? 'not yet'}</span>}
        {status && <span className="mt-status">{status}</span>}
      </div>
      <div className="mt-line" aria-hidden="true">
        <span className="mt-track"><span className="mt-done" style={{ width: `${pct}%` }}></span></span>
        {stops.map((st, i) => <span key={i} className={`mt-stop${st.done ? ' done' : ''}${i === 0 || i === stops.length - 1 ? ' end' : ''}`} style={{ left: `${(i / (stops.length - 1)) * 100}%` }}></span>)}
        <span className="mt-here" style={{ left: `${pct}%` }}><Icon name="train" /></span>
      </div>
      <div className="mt-ends"><span>{a.from}</span><span className="mt-where">{where}</span><span>{a.to}</span></div>
      <p className="mt-say">{f.text}</p>
      <div className="mt-again"><CheckAgain {...again} />{meet && <BoardShare make={() => boardImage({
        kicker: 'The train you’re tracking', name: `The ${t12(s.std)} from ${a.from}`, kind: kind(s),
        dep: dep ? { label: `Expected to leave ${a.from}`, time: dep.exp ? bigTime(dep.exp, s.std) : '?', platform: depPlat, status: dep.status, off: dep.status !== 'On time' } : undefined,
        label: `${l?.arrived ? 'Got into' : 'Expected into'} ${a.to}`, time: l?.exp ? bigTime(l.exp, s.std) : '?',
        platform: l?.platform ?? null, noPlat: !!l?.noPlat, status, tone: f.tone,
        stops, pct, from: a.from, to: a.to, where, text: f.text,
        foot: `Checked at ${t12(clock(a.taken))} on ${dateShort(new Date(a.taken))}`,
      })} file={`trainchecker-tracking-${a.fromCrs}-${a.toCrs}.png`} words={{
        title: `Trainchecker: the ${t12(s.std)} from ${a.from}`,
        // A short line, as the picture already says it all (John, December 15th 2026). Once it's in, no "follow": the
        // journey's link instead (as Message home).
        text: f.state === 'arrived'
          ? `Here’s how the ${t12(s.std)} train from ${a.from} to ${a.to} ran. See how the trains are doing on Trainchecker:`
          : `Here’s the progress of the ${t12(s.std)} train from ${a.from} to ${a.to}. Follow it on Trainchecker:`,
        url: f.state === 'arrived' ? `${location.origin}/#${a.fromCrs}-${a.toCrs}` : `${location.origin}/${followHash({ from: a.fromCrs, to: a.toCrs, std: s.std, id: s.id.slice(0, 8), date: ukDay(new Date(a.taken)) })}`,
      }} />}</div>
    </section>
  )

  if (meet) {
    const link = `${location.origin}/${followHash({ from: a.fromCrs, to: a.toCrs, std: s.std, id: s.id.slice(0, 8), date: ukDay(new Date(a.taken)) })}`
    return (
      <Fragment key={pick.m.id}>
        {head}
        {/* Not the way to the platform: someone meeting a train usually can't get past the ticket gates (John, December 4th
            2026). Instead where the exits are. */}
        {/* Once it's in, where to meet rather than where to wait, and no page to keep an eye on (fresh look 2.6, December
            16th 2026; the wording is Claude's draft). */}
        {exits && <Sec title={f.state === 'arrived' ? 'Where to meet' : 'Where to wait'}>
          {/* The Exits section's summary, its first sentence only (John, December 4th 2026). */}
          {exits && <p>{f.state === 'arrived' ? 'It’s in, so whoever you’re meeting will be heading for the exits. ' : ''}{stationLine(a.to, exits).split(/(?<=\.)\s(?=[A-Z])/)[0]}</p>}
        </Sec>}
        {f.state !== 'arrived' && <Sec title="Keep an eye on it">
          <p className="muted">This train has a page of its own, which you can keep open or save.</p>
          {/* A button, not a small link (fresh look 4.5). */}
          <p><a className="btn btn-secondary" href={link}>Open its own page <Icon name="right" /></a></p>
        </Sec>}
        <Arrivals a={a} />
        <QuoteCard />
      </Fragment>
    )
  }
  return (
    <Fragment key={pick.m.id}>
      {head}
      {/* Tell someone first, above the way out (John, December 16th 2026). */}
      <Sec title="Tell someone"><p className="muted">{f.state === 'arrived' ? 'Send the details.' : 'Send the details, with a link they can use to follow your train.'}</p><MessageHome a={a} again={again} fixed={pick.m.id} /></Sec>
      <Exits a={a} fixed={pick.m.id} />
      <Sec title="Changing trains?"><Connection a={a} days={days} again={again} fixed={pick.m.id} /></Sec>
      {f.state !== 'arrived' && <FactCard key={`${factFrom}-${nextCode}`} from={factFrom} to={a.toCrs} fromName={a.from} toName={a.to} stops={factStops} />}
      {/* The quote of the day back at the bottom (John, December 4th 2026). */}
      <QuoteCard />
    </Fragment>
  )
}

/** Tracking's list under hour headings by when each train is due in: "Just in" (in within the last three minutes),
 *  then "6.17 to 7.17am", "7.17 to 8.17am", "8.17 to 9.17am" (as My train's headings; "Just in" is Claude's draft). */
function byArrival<T extends { s: { sta: string | null }; m: { exp: string | null } }>(now: string, items: T[]): { head: string; items: T[] }[] {
  const due = (x: T) => diff(now, x.m.exp ?? x.s.sta!)
  const plus = (m: number) => { const [h, mi] = now.split(':').map(Number); const t = (h * 60 + mi + m) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` }
  const out: { head: string; items: T[] }[] = []
  const inNow = items.filter((x) => due(x) < 0)
  if (inNow.length) out.push({ head: 'Just in', items: inNow })
  for (let f = 0; f < MY_TRAIN_AHEAD; f += 60) {
    const these = items.filter((x) => { const m = due(x); return m >= f && (m < f + 60 || (f + 60 >= MY_TRAIN_AHEAD && m <= MY_TRAIN_AHEAD)) })
    if (these.length) out.push({ head: rangeSay(t12(plus(f)), t12(plus(Math.min(f + 60, MY_TRAIN_AHEAD)))), items: these })
  }
  return out
}

/** Share the panel as a picture (John, December 15th 2026), sent with the train's sentence and a link to its own page. */
function BoardShare({ make, file, words }: { make: () => HTMLCanvasElement; file: string; words: { title: string; text: string; url: string } }) {
  const [said, setSaid] = useState('')
  const touch = isTouch()
  const share = async () => {
    setSaid('')
    const r = await deliverImage(make(), file, words)
    setSaid(r === 'copied' ? 'Copied' : r === 'saved' ? 'Saved as a picture' : '')
  }
  return <>
    <button type="button" className="btn btn-secondary" onClick={share}><Icon name={touch ? 'share' : 'copy'} /> {touch ? 'Share' : 'Copy'} this train</button>
    {said && <span className="share-status" role="status">{said}</span>}
  </>
}

/** A section of the view, a card as in All trains (John, December 4th 2026). Outside MyTrain, so the sections inside keep what's been typed when the
 *  view draws again. */
function Sec({ title, children }: { title: string; children: ReactNode }) {
  return <section className="card sec block mt-sec"><h3>{title}</h3>{children}</section>
}
