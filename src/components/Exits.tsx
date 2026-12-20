// "Station exits" (John, November 22nd 2026), under Arrivals: where B's ways out are, then "Which
// train are you on?" and, for that train, the way out from the platform it comes into. Left off
// where the exits aren't known. The wording is in lib/exits.ts.
import { Fragment, useEffect, useMemo, useState } from 'react'
import { diff, type Analysis } from '../lib/analyse.ts'
import { mineOf, shownTrains, whichTrain } from '../lib/connection.ts'
import { heading, platformWayOut, sharedPlatform, stationLine, trainLine, type ExitsTable } from '../lib/exits.ts'
import { fetchArrPlatform } from '../lib/load.ts'
import { platformSide, withSide, type Positions, type SidesTable } from '../lib/platformSide.ts'
import sidesData from '../data/platform-sides.json'
import { kindOf, t12 } from '../lib/sentences.ts'
import { rowEnd, useGridCols } from '../lib/useGridCols.ts'
import { BoxShare } from './BoxShare.tsx'
import { FindMyTrain } from './FindMyTrain.tsx'
import { Icon } from './Icon.tsx'

type Got = { s: 'idle' } | { s: 'ok'; platform: string | null } | { s: 'failed' }

/** `fixed`: the train already chosen (the "My train" mock-ups, December 4th 2026): only the way out for it. */
/** `only`: just the heading and the station's summary (All trains in the mock-ups, John, December 4th 2026). */
export function Exits({ a, fixed, only: summaryOnly }: { a: Analysis; fixed?: string; only?: boolean }) {
  const [table, setTable] = useState<ExitsTable | null>(null)
  const [mineId, setMineId] = useState<string | null>(fixed ?? null)
  const [asked, setGot] = useState<Got>({ s: 'idle' })
  // The trains "Find my train from my location" found near you (full ids), marked in the list.
  const [near, setNear] = useState<string[]>([])
  // How many trains sit side by side in the list (one on a phone).
  const [grid, cols] = useGridCols([table, a])
  useEffect(() => {
    let current = true
    import('../data/exits.json').then((m) => current && setTable(m.default as unknown as ExitsTable), () => {})
    return () => { current = false }
  }, [])
  // Which side the platform is on, in My train only, at the stations in the table (Reading and Paddington, John,
  // December 20th 2026). The stations' positions are loaded only there.
  const sides = sidesData as unknown as SidesTable
  const [pos, setPos] = useState<Positions | null>(null)
  useEffect(() => {
    if (!fixed || !sides[a.toCrs]) return
    let current = true
    import('../data/station-pos.json').then((m) => current && setPos(m.default as unknown as Positions), () => {})
    return () => { current = false }
  }, [fixed, a.toCrs, sides])
  // The trains you might be on, as in Connections.
  // The train chosen in My train is kept whatever its time (fresh look 2.1, December 16th 2026).
  const all = useMemo(() => { const isFixed = (s: { id: string }) => !!fixed && s.id.slice(0, 8) === fixed; return [...a.past, ...a.ahead].filter((s) => !s.cancelled && s.sta && (s.rel <= 120 || isFixed(s))).map((s) => ({ s, m: mineOf(s) }))
    .filter(({ m, s }) => (m.exp ? diff(a.now, m.exp) >= (isFixed(s) ? -30 : -3) : s.rel >= -120))
    // A train that ends here isn't offered when its platform can't be seen (John, November 22nd 2026:
    // "we don't ask what train they're on, so then we don't have to say we don't know"). With the
    // arrival board (November 25th 2026) it can be, so every train is offered.
    .filter(({ s }) => a.arr !== null || s.destination !== a.to) }, [a, fixed])
  // What the list shows: the first eight, or at A only the trains still to leave (FindMyTrain).
  const [only, setOnly] = useState<string[] | null>(null)
  const mines = useMemo(() => (only ? all.filter(({ s }) => only.includes(s.id)).slice(0, 8) : shownTrains(a.now, all, ({ s }) => s)), [all, only, a.now])
  const pick = all.find(({ m }) => m.id === mineId)
  const e = table?.[a.toCrs]
  const arr = pick ? pick.m.exp ?? pick.m.sta ?? '' : ''
  // With the train chosen and its platform on B's arrival board, no need to ask again.
  const arrPlat = fixed ? a.arr?.find((x) => x.id.slice(0, 8) === fixed.slice(0, 8))?.platform ?? null : null
  const got: Got = arrPlat ? { s: 'ok', platform: arrPlat } : asked
  useEffect(() => {
    if (!mineId || !arr || !e || e.k === 'concourse') return
    if (arrPlat) return
    let current = true
    fetchArrPlatform({ at: a.toCrs, from: a.fromCrs, train: mineId, arr }).then((platform) => current && setGot({ s: 'ok', platform }), () => current && setGot({ s: 'failed' }))
    return () => { current = false }
  }, [mineId, arr, a.toCrs, a.fromCrs, a.taken, e, arrPlat])
  if (!e) return null
  // Only without the arrival board is a train that ends here one whose platform can't be seen.
  const ends = !!pick && pick.s.destination === a.to && a.arr === null
  // In, with no platform given (National Rail's arrival board doesn't always say): the station's own summary, not
  // "check again nearer the time" (fresh look 2.2, December 16th 2026).
  const inNoPlat = !!pick && pick.m.arrived && got.s === 'ok' && !got.platform && e.k !== 'concourse'
  const answer = !pick ? null
    : e.k === 'concourse' ? trainLine(e, null, ends)
    : inNoPlat ? stationLine(a.to, e)
    // Once it's in, "came into", not "is due into" (Claude's draft, December 16th 2026).
    : got.s === 'ok' ? trainLine(e, got.platform, ends).replace(/^Your train is due into platform/, pick.m.arrived ? 'Your train came into platform' : 'Your train is due into platform') : null
  // From the stop before B (the train's last call before it, or A), while it's still on its way.
  const side = fixed && pick && pos && !pick.m.arrived && got.s === 'ok' && got.platform
    ? platformSide(sides, a.toCrs, got.platform, pick.s.calls?.at(-1)?.[0] ?? a.fromCrs, pos) : null
  // The answer straight under the train you tapped (John, November 25th 2026: with many trains it
  // appeared below the whole list, out of sight on a phone). On a computer the trains sit in
  // columns, so it goes under the end of that row, across the full width.
  const reply = !pick ? null : (
    <div className="tap-reply">
      {got.s === 'idle' && e.k !== 'concourse' && <p className="muted" role="status"><span className="spinner" aria-hidden="true"></span>Asking National Rail which platform it’s coming into…</p>}
      {got.s === 'failed' && <p role="alert">Sorry, National Rail’s live arrivals couldn’t be reached just now. Please try again in a minute.</p>}
      {answer && <p className="exit-answer" aria-live="polite">{withSide(answer, side)}</p>}
      {/* Share just below the answer (John, November 25th 2026: "Share these directions", the rest of the wording agreed). */}
      {/* No Share while the platform isn't known: there are no directions yet to share (John, December 16th 2026). */}
      {answer && pick && (e.k === 'concourse' || (got.s === 'ok' && got.platform)) && <BoxShare taken={a.taken} w={{
        kicker: 'EXITS', heading: `Arriving at ${a.to} on the ${t12(pick.s.std)} from ${a.from}`, text: answer,
        sent: `Here’s the way out at ${a.to} from the ${t12(pick.s.std)} ${a.from} train, from Trainchecker.`, what: 'these directions',
        file: `trainchecker-exits-${a.fromCrs}-${a.toCrs}.png`, hash: `#${a.fromCrs}-${a.toCrs}`,
      }} />}
    </div>
  )
  if (summaryOnly) return <section className="card sec block exits"><h3>{heading(a.to, e)}</h3><p>{stationLine(a.to, e)}</p></section>
  if (fixed) return <section className="card sec block mt-sec"><h3>Leaving at {a.to}</h3><div className="mt-part">{reply ?? <p>{stationLine(a.to, e)}</p>}</div></section>
  // The trains "Find my train from my location" found go first, with "Or choose another" above the
  // rest (John, November 26th 2026); each list puts the answer under its own row.
  const found = all.filter(({ s }) => near.includes(s.id))
  const rest = mines.filter(({ s }) => !near.includes(s.id))
  // Fast, slower or Elizabeth Line, when the journey has more than one kind (two "4.42pm"s told apart).
  const kind = kindOf(a, all.map(({ s }) => s))
  // The trains in the list whose platforms have been announced, from the arrival board (John, November
  // 28th 2026): if they all share one, say so first, with the way out from it. Trains that have already
  // got in aren't counted ("are coming into").
  const platOf = (id: string) => a.arr?.find((x) => x.id.slice(0, 8) === id.slice(0, 8))?.platform ?? null
  const shared = e.k === 'concourse' ? null : sharedPlatform(mines.filter(({ m }) => !m.arrived).map(({ s }) => platOf(s.id)))
  const sharedWay = shared ? platformWayOut(e, shared.platform) : ''
  const list = (l: typeof mines) => {
    const after = rowEnd(l.findIndex(({ m }) => m.id === mineId), cols, l.length)
    return l.map(({ s, m }, i) => (
      <Fragment key={m.id}>
        <button type="button" className={`cmine${m.id === mineId ? ' on' : ''}${near.includes(s.id) ? ' near' : ''}`} aria-pressed={m.id === mineId}
          onClick={() => { if (m.id !== mineId) setGot({ s: 'idle' }); setMineId(m.id) }}>
          <b>{t12(s.std)}</b> from {a.from}{kind(s) && <span className="ckind">{'· '}{kind(s)}</span>}
          <span className="muted small">{!m.exp ? 'delayed, no time given yet' : m.arrived ? `got in at ${t12(m.exp)}` : m.lateBy >= 1 ? `now expected into ${a.to} at ${t12(m.exp)}` : `expected into ${a.to} at ${t12(m.exp)}`}</span>
        </button>
        {i === after && reply}
      </Fragment>
    ))
  }
  return (
    <section className="card sec block exits">
      <h3>{heading(a.to, e)}</h3>
      <p>{stationLine(a.to, e)}</p>
      {/* The trains folded away, as Arrivals and Connections are (John, November 25th 2026). */}
      {mines.length > 0 && e.k !== 'concourse' && (
        <details className="advice exits-fold">
        <summary>Check directions from your train <Icon name="down" /></summary>
        <div className="cstep">
          {shared && <div className="exit-shared">
            <p>{shared.line}</p>
            {sharedWay && <p className="exit-answer">{sharedWay}</p>}
            {sharedWay && <BoxShare taken={a.taken} w={{
              kicker: 'EXITS', heading: `Arriving at ${a.to} on platform ${shared.platform}`, text: `${shared.line} ${sharedWay}`, paras: [shared.line, sharedWay],
              sent: `Here’s the way out at ${a.to} from platform ${shared.platform}, from Trainchecker.`, what: 'these directions',
              file: `trainchecker-exits-${a.fromCrs}-${a.toCrs}.png`, hash: `#${a.fromCrs}-${a.toCrs}`,
            }} />}
          </div>}
          <p className="cq">{shared ? 'Check if your train’s platform has been confirmed.' : whichTrain(a.now, mines.map(({ s }) => s))}</p>
          <FindMyTrain a={a} trains={all.map(({ s }) => s)} onFound={(pick, ids, show) => {
            setNear(ids)
            setOnly(show)
            const m = all.find(({ s }) => s.id === pick)?.m
            if (m) { if (m.id !== mineId) setGot({ s: 'idle' }); setMineId(m.id) }
          }} />
          {found.length > 0 && <div className="cmines" role="group" aria-label={`Trains near you from ${a.from}`}>{list(found)}</div>}
          {found.length > 0 && rest.length > 0 && <p className="small muted cor">Or choose another</p>}
          <div className="cmines" ref={grid} role="group" aria-label={`Trains from ${a.from}`}>{list(rest)}</div>
        </div>
        </details>
      )}
    </section>
  )
}
