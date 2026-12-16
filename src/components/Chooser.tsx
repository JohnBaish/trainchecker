// The station boxes (SPEC §8.1): "From", "To", the location button, "Show trains" and the recent journeys. Each
// box suggests stations as you type; the arrow keys move through the suggestions and Enter
// chooses one; a tap or click chooses straight away.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { alsoStarting, complete, nameOf, resolve, suggest } from '../lib/stations.ts'
import { forget, hashOf, recentJourneys, type Journey } from '../lib/route.ts'
import { milesSay, nearest, type Positions } from '../lib/nearby.ts'
import { Icon } from './Icon.tsx'

export function StationBox({ label, value, onChange, error, go, next, boxRef, prefer }: { label: string; value: string; onChange: (v: string) => void; error: string | null; go?: () => void; next?: () => void; boxRef?: { current: HTMLInputElement | null }; prefer?: Set<string> }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(-1)
  // Leaving the box closes the list a moment later: on an iPhone, tapping a suggestion first
  // takes the cursor out of the box, and closing at once removed the list before the tap
  // arrived (John, November 17th 2026).
  const closing = useRef<number | undefined>(undefined)
  const own = useRef<HTMLInputElement>(null)
  const box = boxRef ?? own
  useEffect(() => () => window.clearTimeout(closing.current), [])
  const list = open ? suggest(value, 8, prefer) : []
  const exact = complete(value, list)
  const shown = exact ? [] : list
  // A station recognised (John, December 4th 2026): a tick and its code in the box, the name tidied to its proper form on
  // leaving the box or pressing Return, other stations starting the same way offered under it, and a name that isn't a
  // station said so on leaving the box rather than only after "Show trains".
  // A three-letter word counts only in capitals ("RDG"): typed in small letters it's more likely the start of a name ("Bat",
  // on the way to "Bath Spa"), and a tick there would name the wrong station.
  const code = /^\s*[A-Za-z]{3}\s*$/.test(value) && value.trim() !== value.trim().toUpperCase() ? null : resolve(value)
  const also = code ? alsoStarting(value, code) : []
  const [left, setLeft] = useState<string | null>(null)
  const latest = useRef(value)
  useEffect(() => { latest.current = value }, [value])
  const tidy = () => { const c = resolve(latest.current); if (c && nameOf(c) !== latest.current) onChange(nameOf(c)) }
  const choose = (name: string) => { window.clearTimeout(closing.current); onChange(name); setOpen(false); setAt(-1); setLeft(null) }
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && shown.length) { e.preventDefault(); setOpen(true); setAt((at + 1) % shown.length) }
    else if (e.key === 'ArrowUp' && shown.length) { e.preventDefault(); setAt(at <= 0 ? shown.length - 1 : at - 1) }
    else if (e.key === 'Escape') { setOpen(false); setAt(-1) }
    else if (e.key === 'Enter') {
      // In From, Return chooses the highlighted suggestion (if any) and moves on to To (fresh look
      // 4.3); in To, it chooses or shows the trains.
      if (at >= 0 && shown[at]) { e.preventDefault(); choose(shown[at][1]); next?.() }
      else if (go) { e.preventDefault(); setOpen(false); tidy(); go() }
      else if (next) { e.preventDefault(); setOpen(false); tidy(); next() }
    }
  }
  return (
    <div className="station">
      <label htmlFor={id}>{label}</label>
      <div className="field">
      <input
        ref={box} id={id} className={`input${value ? ' has-clear' : ''}${code ? ' has-ok' : ''}`} value={value} placeholder="A station" autoComplete="off" autoCorrect="off" spellCheck={false}
        autoCapitalize="words" enterKeyHint={go ? 'go' : 'next'} role="combobox" aria-expanded={shown.length > 0} aria-controls={`${id}-list`}
        aria-activedescendant={at >= 0 && shown[at] ? `${id}-${at}` : undefined} aria-invalid={!!error}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setAt(-1); setLeft(null) }}
        onFocus={() => { window.clearTimeout(closing.current); setOpen(true) }}
        onBlur={() => {
          closing.current = window.setTimeout(() => {
            setOpen(false)
            // After the list's own moment, so a suggestion tapped isn't taken for leaving with the half-typed name.
            const v = latest.current
            if (resolve(v)) tidy()
            else setLeft(v.trim() ? 'Choose a station from the list.' : null)
          }, 300)
        }} onKeyDown={key}
      />
      {/* A cross to empty the box in one tap, on a phone above all (John, November 18th 2026). It
          keeps the cursor in the box, so the keyboard stays up for the new station. */}
      {code && <span className="ok" aria-label={`${nameOf(code)} recognised`}>{code}<Icon name="check" /></span>}
      {value && (
        <button type="button" className="clear" aria-label={`Clear ${label}`} title="Clear"
          onMouseDown={(e) => e.preventDefault()} onClick={() => { onChange(''); setOpen(true); setAt(-1); box.current?.focus() }}>
          <Icon name="clear" />
        </button>
      )}
      </div>
      {shown.length > 0 && (
        <ul className="suggest" id={`${id}-list`} role="listbox">
          {shown.map(([code, name], i) => (
            <li key={code} id={`${id}-${i}`} role="option" aria-selected={i === at} className={i === at ? 'at' : undefined}
              onMouseDown={(e) => e.preventDefault()} onClick={() => choose(name)}>
              {name} <span className="muted small">{code}</span>
            </li>
          ))}
        </ul>
      )}
      {also.length > 0 && open && !shown.length && (
        <p className="also small">Or: {also.map(([c, n], i) => (
          <span key={c}>{i > 0 && ' · '}<button type="button" className="also-pick" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(n)}>{n}</button></span>
        ))}</p>
      )}
      {(error ?? left) && <p className="err">{error ?? left}</p>}
    </div>
  )
}

type Near = { s: 'idle' } | { s: 'busy' } | { s: 'done'; list: [string, number][] } | { s: 'denied' } | { s: 'lost' }

export function Chooser({ journey, first, onClose }: { journey?: Journey; first?: boolean; onClose?: () => void }) {
  const [from, setFrom] = useState(journey ? nameOf(journey.from) : '')
  const [to, setTo] = useState(journey ? nameOf(journey.to) : '')
  const [errors, setErrors] = useState<[string | null, string | null]>([null, null])
  // Recent kept in state, so a cross takes a journey off at once (John, December 16th 2026).
  const [recent, setRecent] = useState(recentJourneys)
  const [near, setNear] = useState<Near>({ s: 'idle' })
  const toBox = useRef<HTMLInputElement>(null)
  // Wording of the two messages: Agreed by John, November 17th 2026.
  const go = () => {
    const a = resolve(from), b = resolve(to)
    const e: [string | null, string | null] = [
      a ? null : from.trim() ? 'Choose a station from the list.' : 'Type a station.',
      b ? null : to.trim() ? 'Choose a station from the list.' : 'Type a station.',
    ]
    if (a && b && a === b) e[1] = 'Choose a different station from the first.'
    setErrors(e)
    if (e[0] || e[1]) return
    const h = hashOf({ from: a!, to: b! })
    if (location.hash === h) onClose?.()
    else location.hash = h
  }
  // The stations near you (John, December 16th 2026), in place of the swap button, which is also at
  // the top of the page once a journey is chosen. Your position is used only on the device.
  const canLocate = typeof navigator !== 'undefined' && !!navigator.geolocation
  const locate = () => {
    if (near.s === 'done') { setNear({ s: 'idle' }); return }
    setNear({ s: 'busy' })
    const pos = import('../data/station-pos.json').then((m) => m.default as unknown as Positions)
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        try { setNear({ s: 'done', list: nearest([p.coords.latitude, p.coords.longitude], await pos) }) }
        catch { setNear({ s: 'lost' }) }
      },
      (e) => setNear(e.code === e.PERMISSION_DENIED ? { s: 'denied' } : { s: 'lost' }),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 },
    )
  }
  const pick = (which: 'from' | 'to', code: string) => {
    if (which === 'from') { setFrom(nameOf(code)); setErrors([null, errors[1]]) }
    else { setTo(nameOf(code)); setErrors([errors[0], null]) }
    setNear({ s: 'idle' })
  }
  return (
    <section className="card chooser">
      {first ? <h2>How are the trains running?</h2> : <div className="card-kicker">Choose a journey</div>}
      <div className={`pick${canLocate ? '' : ' no-here'}`}>
        <div className="from"><StationBox label="From" value={from} onChange={setFrom} error={errors[0]} next={() => toBox.current?.focus()} /></div>
        {canLocate && (
          <div className="here-wrap">
            <span className="here-label" aria-hidden="true">Near me</span>
            <button type="button" className={`btn btn-secondary here${near.s === 'done' ? ' on' : ''}`} aria-label="Stations near you" title="Stations near you"
              aria-expanded={near.s === 'done'} onClick={locate} disabled={near.s === 'busy'}>
              <Icon name="locate" />
            </button>
          </div>
        )}
        <div className="to"><StationBox label="To" value={to} onChange={setTo} error={errors[1]} go={go} boxRef={toBox} /></div>
        <div className="go"><button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={go}>Show trains</button></div>
      </div>
      {near.s === 'busy' && <p className="small muted nearby-said" role="status"><span className="spinner" aria-hidden="true"></span>Finding stations near you…</p>}
      {near.s === 'denied' && <p className="nearby-said" role="status">Trainchecker wasn’t allowed to see where you are. You can change that in your browser’s settings, or type the stations above.</p>}
      {near.s === 'lost' && <p className="nearby-said" role="status">Your location couldn’t be found. Please try again, or type the stations above.</p>}
      {near.s === 'done' && (
        <div className="nearby">
          <p className="nearby-head"><span className="card-kicker">Stations near you</span> <span className="small muted">Your location stays on this device.</span></p>
          <ul>
            {near.list.map(([c, m]) => (
              <li key={c}>
                <span className="nearby-name">{nameOf(c)}<span className="muted small nearby-dist">{milesSay(m)}</span></span>
                <span className="nearby-acts">
                  <button type="button" className="btn btn-secondary" aria-label={`From ${nameOf(c)}`} onClick={() => pick('from', c)}>From</button>
                  <button type="button" className="btn btn-secondary" aria-label={`To ${nameOf(c)}`} onClick={() => pick('to', c)}>To</button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {recent.length > 0 && (
        <div className="recent">
          <span className="small muted">Recent:</span>
          {recent.map((r) => (
            <span key={hashOf(r)} className="chip recent-chip">
              <a href={hashOf(r)} onClick={() => { if (location.hash === hashOf(r)) onClose?.() }}>{r.label}</a>
              <button type="button" className="recent-x" aria-label={`Remove ${r.label} from Recent`} title="Remove"
                onClick={() => { forget(r); setRecent(recentJourneys()) }}>
                <Icon name="clear" />
              </button>
            </span>
          ))}
        </div>
      )}
    </section>
  )
}
