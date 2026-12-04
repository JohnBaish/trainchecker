// The station boxes (SPEC §8.1): "From", "To", swap, "Show trains" and the recent journeys. Each
// box suggests stations as you type; the arrow keys move through the suggestions and Enter
// chooses one; a tap or click chooses straight away.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { alsoStarting, complete, nameOf, resolve, suggest } from '../lib/stations.ts'
import { hashOf, recentJourneys, type Journey } from '../lib/route.ts'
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

export function Chooser({ journey, first, onClose }: { journey?: Journey; first?: boolean; onClose?: () => void }) {
  const [from, setFrom] = useState(journey ? nameOf(journey.from) : '')
  const [to, setTo] = useState(journey ? nameOf(journey.to) : '')
  const [errors, setErrors] = useState<[string | null, string | null]>([null, null])
  const recent = recentJourneys()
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
  return (
    <section className="card chooser">
      {first ? <h2>How are the trains running?</h2> : <div className="card-kicker">Choose a journey</div>}
      <div className="pick">
        <div className="from"><StationBox label="From" value={from} onChange={setFrom} error={errors[0]} next={() => toBox.current?.focus()} /></div>
        <button type="button" className="btn btn-secondary swap" aria-label="Swap the stations" title="Swap the stations"
          onClick={() => { setFrom(to); setTo(from); setErrors([errors[1], errors[0]]) }}>
          <Icon name="swap" />
        </button>
        <div className="to"><StationBox label="To" value={to} onChange={setTo} error={errors[1]} go={go} boxRef={toBox} /></div>
        <div className="go"><button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={go}>Show trains</button></div>
      </div>
      {recent.length > 0 && (
        <div className="recent">
          <span className="small muted">Recent:</span>
          {recent.map((r) => <a key={hashOf(r)} className="chip" href={hashOf(r)} onClick={() => { if (location.hash === hashOf(r)) onClose?.() }}>{r.label}</a>)}
        </div>
      )}
    </section>
  )
}
