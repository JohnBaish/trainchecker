// "Other ways to go" (December 28th 2026), under the verdict when no direct train runs because of engineering work:
// where National Rail says tickets are accepted, each with that journey to look up here, and its replacement buses, in
// its own words and for today only (waysRound() in lib/incidents.ts). Nothing when its advice has none for this journey.
import { useEffect, useState } from 'react'
import { waysRound, type Closure } from '../lib/incidents.ts'
import type { Positions } from '../lib/nearby.ts'
import { hashOf } from '../lib/route.ts'
import { WAYS } from '../lib/sentences.ts'
import { nameOf } from '../lib/stations.ts'
import { Icon } from './Icon.tsx'

/** `inside`: within Connections' fold, with no card of its own. */
export function WaysRound({ c, from, to, now, inside }: { c: Closure; from: string; to: string; now: Date; inside?: boolean }) {
  const [pos, setPos] = useState<Positions | null>(null)
  useEffect(() => {
    let current = true
    import('../data/station-pos.json').then((m) => current && setPos(m.default as unknown as Positions), () => {})
    return () => { current = false }
  }, [])
  if (!pos) return null
  const w = waysRound(c.item, from, to, now, pos)
  if (!w.tickets.length && !w.buses.length) return null
  const body = (
    <>
      {w.tickets.length > 0 && (
        <>
          <p>{WAYS.tickets}</p>
          <ul>
            {w.tickets.map((t) => (
              <li key={t.text}>
                {t.text}
                {t.link && <a className="btn btn-secondary" href={hashOf(t.link)}><Icon name="train" /> {nameOf(t.link.from)} to {nameOf(t.link.to)}</a>}
              </li>
            ))}
          </ul>
          <p className="small muted">{inside ? WAYS.whichThere : WAYS.which}</p>
        </>
      )}
      {w.buses.length > 0 && (
        <>
          <p className="sub">{WAYS.buses}</p>
          <ul>{w.buses.map((b) => <li key={b}>{b}</li>)}</ul>
        </>
      )}
    </>
  )
  return inside
    ? <div className="ways"><p className="cq">{WAYS.heading}</p>{body}</div>
    : <section className="card sec block ways"><h3>{WAYS.heading}</h3>{body}</section>
}
