// The network of stretches and the stations' positions, for tracing a closed line (whyNone() in lib/incidents.ts):
// fetched only when no train is found (about 45KB). 'loading', then the two, or null when they couldn't be had.
import { useEffect, useMemo, useState } from 'react'
import type { Days } from '../../api/days.ts'
import { whyNone } from './incidents.ts'
import type { PnData } from './passesNear.ts'
import { network } from './passesNear.ts'
import type { Positions } from './nearby.ts'

export type Net = { d: PnData; pos: Positions }
export function useNetwork(want: boolean): Net | null | 'loading' {
  const [net, setNet] = useState<Net | null | 'loading'>('loading')
  useEffect(() => {
    if (!want) return
    let current = true
    Promise.all([network(), import('../data/station-pos.json')])
      .then(([n, m]) => current && setNet({ d: n.d, pos: m.default as unknown as Positions }), () => current && setNet(null))
    return () => { current = false }
  }, [want])
  return net
}

/** whyNone(), worked out once for a journey and its answers, not at each redraw (it takes a moment on a phone). Null
 *  until everything it needs is in, or when `days` is null. */
export function useWhyNone(days: Days | null, p: { fromCrs: string; toCrs: string; from: string; to: string }, empty: boolean, net: Net | null | 'loading') {
  const { fromCrs, toCrs, from, to } = p
  return useMemo(() => (days && net !== 'loading' ? whyNone(days, { fromCrs, toCrs, from, to, route: [] }, empty, net) : null), [days, fromCrs, toCrs, from, to, empty, net])
}
