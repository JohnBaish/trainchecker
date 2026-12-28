// "Connections" (John, November 21st 2026), under the quote of the day, laid out as Arrivals is: a
// heading, a line, and a fold ("Check trains leaving B"); inside it, step by step: where you're going next from B, which train from A you're on, and the answer
// in a sentence, with the other trains you could change onto. A prototype: the headings, questions
// and messages here are Claude's drafts; the answer's wording is in lib/connection.ts.
import { Fragment, useEffect, useMemo, useState } from 'react'
import { clock, diff, type Analysis } from '../lib/analyse.ts'
import { PLAN_AHEAD, answer, byHour, chipLabel, choices, firstChoice, mineOf, speeds, whichTrain, type Mine } from '../lib/connection.ts'
import { fetchConnect, fetchPlaces } from '../lib/load.ts'
import { closedLine } from '../lib/myTrain.ts'
import { hashOf } from '../lib/route.ts'
import { useNetwork, useWhyNone } from '../lib/useNetwork.ts'
import { dayName, kindOf, maybeWork, noOnward, t12, workUntil } from '../lib/sentences.ts'
import type { DaysState } from './DaysAhead.tsx'
import { WaysRound } from './WaysRound.tsx'
import { answerImage, deliverImage, isTouch } from '../lib/share.ts'
import { nameOf, resolve } from '../lib/stations.ts'
import type { Connect } from '../../api/connect.ts'
import { StationBox } from './Chooser.tsx'
import { FindMyTrain } from './FindMyTrain.tsx'
import { Icon } from './Icon.tsx'
import type { LinksTable } from '../lib/platformLinks.ts'
import { rowEnd, useGridCols } from '../lib/useGridCols.ts'
import { CheckAgain, type Again } from './CheckAgain.tsx'

type Result = { s: 'idle' } | { s: 'ok'; d: Connect } | { s: 'failed' }
const EDGE = { fine: 'good', tight: 'mixed', unlikely: 'prepared', missed: 'prepared', through: 'good', none: 'none', unknown: 'none', early: 'none' } as const

/** `fixed`: the train already chosen (the "My train" mock-ups, December 4th 2026): only where you're going next.
 *  `title`: the section's heading (the planning view's "Changing at Reading?"). */
/** No train from B to C (John, December 28th 2026: Slough to London Paddington, closed): why, where National Rail says,
 *  the other ways to go, and that journey's own page for its advice. */
function NoOnward({ d, days, again }: { d: Connect; days: DaysState; again: Again }) {
  const net = useNetwork(true)
  const shut = useWhyNone(days.s === 'ok' ? days.d : null, { fromCrs: d.at, toCrs: d.to, from: d.atName, to: d.toName }, true, net)?.shut ?? null
  if (days.s === 'loading' || net === 'loading') return <p className="muted" role="status"><span className="spinner" aria-hidden="true"></span>Asking National Rail about trains to {d.toName}…</p>
  const now = days.s === 'ok' ? new Date(days.d.taken) : new Date(d.taken)
  const sure = shut && shut.how !== 'maybe' ? closedLine(shut.how, d.atName, d.toName) : null
  const more = !shut ? null : sure ? workUntil(shut.item, now) : maybeWork(shut.item)
  return (
    <div className="cstep" aria-live="polite">
      <div className={`card verdict state-${sure ? 'prepared' : 'none'} canswer`}><p>{sure ?? noOnward(d.atName, d.toName)}</p>{more && <p>{more}</p>}</div>
      {shut && <WaysRound c={shut} from={d.at} to={d.to} now={now} inside />}
      <div className="share-row in-fold">
        {shut && <a className="btn btn-secondary" href={hashOf({ from: d.at, to: d.to })}>National Rail’s advice</a>}
        <CheckAgain {...again} />
      </div>
    </div>
  )
}

export function Connection({ a, days, again, fixed, title }: { a: Analysis; days: DaysState; again: Again; fixed?: string; title?: string }) {
  const [open, setOpen] = useState(!!fixed)
  const [text, setText] = useState('')
  const [dest, setDest] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [mineId, setMineId] = useState<string | null>(fixed ?? null)
  const [chosen, setChosen] = useState<string | null>(null)
  const [places, setPlaces] = useState<Set<string> | undefined>(undefined)
  const [result, setResult] = useState<Result>({ s: 'idle' })
  const [shared, setShared] = useState('')
  // The trains "Find my train from my location" found near you (full ids), marked in the list.
  const [near, setNear] = useState<string[]>([])
  // How the changing station's platforms connect, loaded only once the card is opened.
  const [links, setLinks] = useState<LinksTable | null>(null)
  useEffect(() => {
    if (!open || links) return
    let current = true
    import('../data/platform-links.json').then((m) => current && setLinks(m.default as unknown as LinksTable), () => {})
    return () => { current = false }
  }, [open, links])

  // The trains you might be on: not cancelled, leaving A within two and a half hours (John, November
  // 29th 2026; it was two), and still on their way or arrived within the last three minutes.
  // The train chosen in My train is kept whatever its time (fresh look 2.1, December 16th 2026).
  const all = useMemo(() => { const isFixed = (s: { id: string }) => !!fixed && s.id.slice(0, 8) === fixed; return [...a.past, ...a.ahead].filter((s) => !s.cancelled && s.sta && (s.rel <= PLAN_AHEAD || isFixed(s))).map((s) => ({ s, m: mineOf(s) }))
    .filter(({ m, s }) => (m.exp ? diff(a.now, m.exp) >= (isFixed(s) ? -30 : -3) : s.rel >= -120)) }, [a, fixed])
  // What the list shows: all of them, under hour headings, or at A only the trains still to leave (FindMyTrain).
  const [only, setOnly] = useState<string[] | null>(null)
  const mines = useMemo(() => (only ? all.filter(({ s }) => only.includes(s.id)).slice(0, 8) : all), [all, only])
  const mine: Mine | null = all.find(({ m }) => m.id === mineId)?.m ?? null

  useEffect(() => {
    if (!open) return
    let current = true
    fetchPlaces(a.toCrs).then((p) => { if (current) setPlaces(new Set(p.places.filter((c) => c !== a.toCrs))) }, () => {})
    return () => { current = false }
  }, [open, a.toCrs])

  const arr = mine ? mine.exp ?? mine.sta ?? '' : ''
  useEffect(() => {
    if (!dest || !mineId) return
    let current = true
    fetchConnect({ at: a.toCrs, to: dest, from: a.fromCrs, train: mineId, arr }).then((d) => current && setResult({ s: 'ok', d }), () => current && setResult({ s: 'failed' }))
    return () => { current = false }
    // a.taken: asked again with each "Check again".
  }, [dest, mineId, arr, a.toCrs, a.fromCrs, a.taken])

  // Whether any train goes from B to C, asked as soon as C is chosen: with none, it says so at once, instead of asking which
  // train you're on first (John, December 28th 2026). If it can't be asked, the questions go on as before.
  const [onward, setOnward] = useState<{ to: string; d: Connect | null } | null>(null)
  useEffect(() => {
    if (!dest) return
    let current = true
    fetchConnect({ at: a.toCrs, to: dest }).then((d) => current && setOnward({ to: dest, d }), () => current && setOnward({ to: dest, d: null }))
    return () => { current = false }
  }, [dest, a.toCrs, a.taken])
  const asked = !!dest && onward?.to === dest
  const nothing = asked && onward.d && !onward.d.trains.length ? onward.d : null

  // How many trains sit side by side in the list (before any early return: it's a hook).
  const [grid, cols] = useGridCols([open, dest, a, asked, !!nothing])

  if (!mines.length) return null

  const go = () => {
    const c = resolve(text)
    const e = !c ? (text.trim() ? 'Choose a station from the list.' : 'Type a station.') : c === a.toCrs || c === a.fromCrs ? 'Choose a different station.' : null
    setError(e)
    if (e || !c) return
    if (c !== dest) { setResult({ s: 'idle' }); setChosen(null) }
    setDest(c)
  }
  // Clearing the box, or typing another station, takes the old answer away (John, December 5th 2026).
  const change = (v: string) => {
    setText(v); setError(null)
    if (dest && resolve(v) !== dest) { setDest(null); setResult({ s: 'idle' }); setChosen(null) }
  }
  const ans = result.s === 'ok' && mine && dest === result.d.to
    ? answer({ now: clock(result.d.taken), from: a.from, at: a.to, to: result.d.toName, mine, arrPlatform: result.d.arrPlatform, trains: result.d.trains, chosen, links: links?.[a.toCrs] ?? null })
    : null
  const others = result.s === 'ok' && mine ? choices(mine, result.d.trains) : []
  const sp = result.s === 'ok' ? speeds(result.d.trains) : new Map()
  const picked = result.s === 'ok' && mine ? chosen ?? firstChoice(mine, result.d.trains)?.id ?? null : null

  // Share: a picture of the answer's box with a sentence and the journey's link (John, November
  // 21st 2026). The sentence is Claude's draft.
  const share = async () => {
    if (!ans || result.s !== 'ok') return
    setShared('')
    const d = result.d, taken = new Date(d.taken)
    const left = all.find(({ m }) => m.id === mineId)?.s.std
    // The heading is John's (November 21st 2026).
    const canvas = answerImage({ heading: `Changing at ${a.to} for ${d.toName}${left ? ` from the ${t12(left)} ${a.from} train` : ''}`, text: ans.text, edge: EDGE[ans.kind], when: `${dayName(taken)}, ${t12(clock(d.taken))}` })
    const r = await deliverImage(canvas, `trainchecker-connection-${a.fromCrs}-${a.toCrs}-${d.to}.png`,
      { title: 'Trainchecker: connections', text: `Here’s how my change at ${a.to} for ${d.toName} looks on Trainchecker.`, url: `${location.origin}/#${a.fromCrs}-${a.toCrs}` })
    setShared(r === 'copied' ? 'Copied' : r === 'saved' ? 'Saved as a picture' : '')
  }
  const touch = isTouch()

  // The answer straight under the train you tapped, as in Exits (John, November 25th 2026); on a
  // computer, under the end of that row.
  const reply = !dest || !mineId ? null : (
    <div className="tap-reply">
      {result.s === 'idle' && <p className="muted" role="status"><span className="spinner" aria-hidden="true"></span>Asking National Rail about trains to {nameOf(dest)}…</p>}
      {result.s === 'failed' && <p role="alert">Sorry, National Rail’s live departures couldn’t be reached just now. Please try again in a minute.</p>}
      {ans && (
        <div className="cstep" aria-live="polite">
          <div className={`card verdict state-${EDGE[ans.kind]} canswer`}><p>{ans.text}</p></div>
          {others.length > 1 && (
            <div className="recent">
              <span className="small muted">Or ask about a different train to {result.s === 'ok' ? result.d.toName : ''}:</span>
              {others.map((t) => (
                <button key={t.id} type="button" className={`chip${t.id === picked ? ' on' : ''}`} aria-pressed={t.id === picked} onClick={() => setChosen(t.id)}>
                  {chipLabel(t, sp)}{t.cancelled ? ' (cancelled)' : mine && t.id === mine.id ? ' (the train you’re on)' : ''}
                </button>
              ))}
            </div>
          )}
          <div className="share-row in-fold">
            <button type="button" className="btn btn-secondary" onClick={share}><Icon name={touch ? 'share' : 'copy'} /> {touch ? 'Share this answer' : 'Copy this answer'}</button>
            <CheckAgain {...again} />
            <span className="share-status" role="status">{shared}</span>
          </div>
        </div>
      )}
    </div>
  )
  // The trains "Find my train from my location" found go first, with "Or choose another" above the
  // rest (John, November 26th 2026); each list puts the answer under its own row.
  const found = all.filter(({ s }) => near.includes(s.id))
  const rest = mines.filter(({ s }) => !near.includes(s.id))
  // Fast, slower or Elizabeth Line, when the journey has more than one kind (two "4.42pm"s told apart).
  const kind = kindOf(a, all.map(({ s }) => s))
  const list = (l: typeof mines) => {
    const after = rowEnd(l.findIndex(({ m }) => m.id === mineId), cols, l.length)
    return l.map(({ s, m }, i) => (
      <Fragment key={m.id}>
        <button type="button" className={`cmine${m.id === mineId ? ' on' : ''}${near.includes(s.id) ? ' near' : ''}`} aria-pressed={m.id === mineId}
          onClick={() => { if (m.id !== mineId) { setResult({ s: 'idle' }); setChosen(null) } setMineId(m.id) }}>
          <b>{t12(s.std)}</b> from {a.from}{kind(s) && <span className="ckind">{'· '}{kind(s)}</span>}
          <span className="muted small">{!m.exp ? 'delayed, no time given yet' : m.arrived ? `got in at ${t12(m.exp)}` : m.lateBy >= 1 ? `now expected into ${a.to} at ${t12(m.exp)}` : `expected into ${a.to} at ${t12(m.exp)}`}</span>
        </button>
        {i === after && reply}
      </Fragment>
    ))
  }

  if (fixed) return (
    <div className="mt-part connect">
      <div className="cstep">
        <p className="cq">Where are you going next from {a.to}?</p>
        <div className="cpick">
          <StationBox label={`From ${a.to} to`} value={text} onChange={change} error={error} go={go} prefer={places} />
          <button type="button" className="btn btn-primary" onClick={go}>Next</button>
        </div>
      </div>
      {nothing ? <NoOnward d={nothing} days={days} again={again} /> : reply}
    </div>
  )
  return (
    <section className="card sec block connect">
      <h3>{title ?? 'Connections'}</h3>
      <details className="advice connect-fold" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Check trains leaving {a.to} <Icon name="down" /></summary>
      <div className="cstep">
        <p className="cq">Where are you going next?</p>
        <div className="cpick">
          <StationBox label={`From ${a.to} to`} value={text} onChange={change} error={error} go={go} prefer={places} />
          <button type="button" className="btn btn-primary" onClick={go}>Next</button>
        </div>
      </div>
      {dest && !asked && <p className="muted" role="status"><span className="spinner" aria-hidden="true"></span>Asking National Rail about trains to {nameOf(dest)}…</p>}
      {nothing && <NoOnward d={nothing} days={days} again={again} />}
      {asked && !nothing && (
        <div className="cstep">
          <p className="cq">{whichTrain(a.now, mines.map(({ s }) => s))}</p>
          <FindMyTrain a={a} trains={all.map(({ s }) => s)} onFound={(pick, ids, show) => {
            setNear(ids)
            setOnly(show)
            const m = all.find(({ s }) => s.id === pick)?.m
            if (m) { if (m.id !== mineId) { setResult({ s: 'idle' }); setChosen(null) } setMineId(m.id) }
          }} />
          {found.length > 0 && <div className="cmines" role="group" aria-label={`Trains near you from ${a.from}`}>{list(found)}</div>}
          {found.length > 0 && rest.length > 0 && <p className="small muted cor">Or choose another</p>}
          {(() => {
            const groups = byHour(a.now, rest, ({ s }) => s)
            // Headings only when there's more than one group to tell apart.
            if (groups.length < 2) return <div className="cmines" ref={grid} role="group" aria-label={`Trains from ${a.from}`}>{list(rest)}</div>
            return groups.map((g, k) => (
              <Fragment key={g.head}>
                <p className="small muted chour">{g.head}</p>
                <div className="cmines" ref={k === 0 ? grid : undefined} role="group" aria-label={`Trains from ${a.from}, ${g.head}`}>{list(g.items)}</div>
              </Fragment>
            ))
          })()}
        </div>
      )}
      </details>
    </section>
  )
}
