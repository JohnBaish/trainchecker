// MOCK-UP (December 4th 2026, for John; design/my-train/README.md): "My train", the view for someone on a train now.
// Asks once which train you're on, then everything is about that train: where it is and when it's expected in, the way
// out at B, a connection, Message home's share, and the Fact of the Journey for the stretch still ahead. Reuses the
// follow page's sentences (lib/follow.ts) and the sections' own code with the train given (`fixed`).
// `look`: "board" (a departure-board panel and plain sections, the different look John asked to see) or "card" (the
// page's usual cards).
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react'
import { diff, type Analysis } from '../lib/analyse.ts'
import { mineOf, shownTrains, whichTrain } from '../lib/connection.ts'
import { followFor, followHash, ukDay } from '../lib/follow.ts'
import { placeName } from '../lib/passesNear.ts'
import { kindOf, num, t12 } from '../lib/sentences.ts'
import { CheckAgain, type Again } from './CheckAgain.tsx'
import { Connection } from './Connection.tsx'
import { Exits } from './Exits.tsx'
import { FindMyTrain } from './FindMyTrain.tsx'
import { Icon } from './Icon.tsx'
import { MessageHome } from './MessageHome.tsx'
import { FactCard, QuoteCard } from './Tail.tsx'
import { Arrivals, useDirs } from './JourneyView.tsx'
import { stationLine, type ExitsTable } from '../lib/exits.ts'

export type Look = 'board' | 'card'

/** `mode`: "mine", the train you're on; "meet", a train you're meeting (John, December 4th 2026): the arrivals at B as
 *  the list, then the same board, where to wait and a link to keep. */
export function MyTrain({ a, again, look, mineId, setMineId, mode = 'mine' }: { a: Analysis; again: Again; look: Look; mineId: string | null; setMineId: (id: string | null) => void; mode?: 'mine' | 'meet' }) {
  const meet = mode === 'meet'
  const [near, setNear] = useState<string[]>([])
  const [only, setOnly] = useState<string[] | null>(null)
  const dirs = useDirs(meet ? a.toCrs : '')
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
      const src = a.arr ?? [...a.past, ...a.ahead]
      return src.filter((s) => !s.cancelled && s.sta).map((s) => ({ s, m: mineOf(s) }))
        .filter(({ m, s }) => { const t = m.exp ?? s.sta!; return diff(a.now, t) >= -3 && diff(a.now, t) <= 180 })
        .sort((x, y) => diff(y.m.exp ?? y.s.sta!, x.m.exp ?? x.s.sta!))
    }
    return [...a.past, ...a.ahead].filter((s) => !s.cancelled && s.sta && s.rel <= 120).map((s) => ({ s, m: mineOf(s) }))
      .filter(({ m, s }) => (m.exp ? diff(a.now, m.exp) >= -3 : s.rel >= -120))
  }, [a, meet])
  const mines = useMemo(() => (meet ? all.slice(0, 12) : only ? all.filter(({ s }) => only.includes(s.id)).slice(0, 8) : shownTrains(a.now, all, ({ s }) => s)), [all, only, a.now, meet])
  const pick = all.find(({ m }) => m.id === mineId)
  const kind = kindOf(a, all.map(({ s }) => s))

  if (!pick) {
    const found = all.filter(({ s }) => near.includes(s.id))
    const rest = mines.filter(({ s }) => !near.includes(s.id))
    const row = ({ s, m }: (typeof all)[number]) => (
      <button key={m.id} type="button" className={`cmine${near.includes(s.id) ? ' near' : ''}`} onClick={() => setMineId(m.id)}>
        {meet ? <>
          <b>{m.exp ? t12(m.exp) : '?'}</b> {m.arrived ? 'got in' : 'expected in'}{a.arr && s.platform && !m.arrived && <span className="ckind">{'· '}platform {s.platform}</span>}
          <span className="muted small">the {t12(s.std)} from {a.from}{kind(s) ? `, ${/Elizabeth/.test(kind(s)) ? kind(s) : kind(s).toLowerCase()}` : ''}{!m.exp ? ', delayed, no time given yet' : m.lateBy >= 2 && !m.arrived ? `, running ${num(m.lateBy)} minutes late` : ''}</span>
        </> : <>
        <b>{t12(s.std)}</b> from {a.from}{kind(s) && <span className="ckind">{'· '}{kind(s)}</span>}
        <span className="muted small">{!m.exp ? 'delayed, no time given yet' : m.arrived ? `got in at ${t12(m.exp)}` : m.lateBy >= 1 ? `now expected into ${a.to} at ${t12(m.exp)}` : `expected into ${a.to} at ${t12(m.exp)}`}</span>
        </>}
      </button>
    )
    const ask = (
      <section className={look === 'board' ? 'mt-ask exits' : 'card sec block exits'}>
        <h3>{meet ? `Which train are you meeting at ${a.to}?` : whichTrain(a.now, mines.map(({ s }) => s))}</h3>
        <p className="muted">{meet ? `The trains from ${a.from} due in the next three hours. Choose one, and everything below will be about it.` : 'Choose it once, and everything below will be about that train.'}</p>
        {!meet && <FindMyTrain a={a} trains={all.map(({ s }) => s)} onFound={(p, ids, show) => {
          setNear(ids); setOnly(show)
          const m = all.find(({ s }) => s.id === p)?.m
          if (m) setMineId(m.id)
        }} />}
        {found.length > 0 && <div className="cmines">{found.map(row)}</div>}
        {found.length > 0 && rest.length > 0 && <p className="small muted cor">Or choose another</p>}
        <div className="cmines">{rest.map(row)}</div>
      </section>
    )
    if (meet) return <>{ask}<Arrivals a={a} /><QuoteCard /></>
    return ask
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
  const where = f.state === 'onway' && calls.length ? `Between ${stops[passed + 1]?.name ?? a.from} and ${stops[passed + 2]?.name ?? a.to}` : f.state === 'waiting' || f.state === 'delayed' ? `Not left ${a.from} yet` : f.state === 'arrived' ? `At ${a.to}` : `On its way to ${a.to}`
  // The Fact of the Journey, for the stretch still ahead of the train.
  const nextCode = left && passed + 1 < calls.length ? calls[passed + 1][0] : null
  const factFrom = f.state === 'onway' ? (passed >= 0 ? calls[passed][0] : a.fromCrs) : a.fromCrs
  const factStops = calls.slice(passed + 1).map((c) => c[0])

  const head = look === 'board' ? (
    <section className={`mt-board tone-${f.tone}`} aria-label="My train">
      <div className="mt-top">
        <span className="mt-kick"><Icon name="train" /> {meet ? 'The train you’re meeting' : 'My train'}</span>
        <button type="button" className="mt-change" onClick={() => setMineId(null)}>Not this train?</button>
      </div>
      <p className="mt-name">The {t12(s.std)} from {a.from}{kind(s) && <span> · {kind(s)}</span>}</p>
      {/* The labels on one line, the time and the platform on the next, lined up (John, December 4th 2026). */}
      <div className={`mt-main${l && (l.platform || l.noPlat) ? '' : ' one'}`}>
        <span className="mt-label">{l?.arrived ? 'Got into' : 'Expected into'} {a.to}</span>
        {l && (l.platform || l.noPlat) && <span className="mt-label mt-r">Platform</span>}
        <span className="mt-time">{l?.exp ? t12(l.exp) : '?'}</span>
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
      <div className="mt-again"><CheckAgain {...again} /></div>
    </section>
  ) : (
    <section className={`card verdict follow state-${f.tone}`}>
      <div className="card-kicker">{meet ? 'The train you’re meeting' : 'My train'} · The {t12(s.std)} from {a.from}</div>
      <p>{f.text}</p>
      <div className="share-row"><CheckAgain {...again} /><button type="button" className="btn btn-ghost" onClick={() => setMineId(null)}>Not this train?</button></div>
    </section>
  )

  if (meet) {
    const pl = l?.platform ?? null
    const guide = pl && dirs ? dirs(pl) : null
    const link = `${location.origin}/${followHash({ from: a.fromCrs, to: a.toCrs, std: s.std, id: s.id.slice(0, 8), date: ukDay(new Date(a.taken)) })}`
    return (
      <Fragment key={pick.m.id}>
        {head}
        {/* Not the way to the platform: someone meeting a train usually can't get past the ticket gates (John, December 4th
            2026). Instead the Exits summary, and the location guide's own summary turned round ("Platform 9 is right by
            the Praed Street exit"). Drafts. */}
        <Sec look={look} title="Where to wait">
          {exits && <p>{stationLine(a.to, exits)}</p>}
          {l?.arrived ? <p>The train is already in{pl ? `, at platform ${pl}` : ''}.</p>
            : !pl ? <p>National Rail hasn’t announced its platform at {a.to} yet. Check again nearer the time.</p>
            : <p>{byExit(guide, pl)}</p>}
        </Sec>
        <Sec look={look} title="Keep an eye on it">
          <p className="muted">This train has a page of its own, which you can keep open or save, and which a traveller can send you too.</p>
          <p><a href={link}>The {t12(s.std)} from {a.from}’s own page</a></p>
        </Sec>
        <Arrivals a={a} />
        <QuoteCard />
      </Fragment>
    )
  }
  return (
    <Fragment key={pick.m.id}>
      {head}
      {look === 'board' ? <Exits a={a} fixed={pick.m.id} /> : <section className="card sec block"><Exits a={a} fixed={pick.m.id} /></section>}
      <Sec look={look} title="Changing trains?"><Connection a={a} again={again} fixed={pick.m.id} /></Sec>
      <Sec look={look} title="Tell someone"><p className="muted">Send when you’ll get in, with a link they can use to follow your train.</p><MessageHome a={a} again={again} fixed={pick.m.id} /></Sec>
      {f.state !== 'arrived' && <FactCard key={`${factFrom}-${nextCode}`} from={factFrom} to={a.toCrs} fromName={a.from} toName={a.to} stops={factStops} />}
      {/* The quote of the day back at the bottom (John, December 4th 2026). */}
      <QuoteCard />
    </Fragment>
  )
}

/** A section of the view: plain, under a rule, in the board look; a card in the card look. Outside MyTrain, so the
 *  sections inside keep what's been typed when the view draws again. */
function Sec({ look, title, children }: { look: Look; title: string; children: ReactNode }) {
  return look === 'board'
    ? <section className="mt-sec"><h3 className="mt-h">{title}</h3>{children}</section>
    : <section className="card sec block"><h3>{title}</h3>{children}</section>
}

/** The location guide's summary turned round for someone meeting the train (John, December 4th 2026): "Platform 9 is
 *  right by the Praed Street entrance" becomes "…exit". Where the platform isn't right by one, a draft sentence. */
function byExit(guide: string[] | null, pl: string): string {
  const first = guide?.[0]?.split(/(?<=\.)\s/)[0] ?? ''
  if (/^Platform \S+ is right by /.test(first)) return first.replace(/\bentrances\b/g, 'exits').replace(/\bentrance\b/g, 'exit')
  return `Platform ${pl} isn’t right by an exit, so passengers will cross the station to one of these.`
}
