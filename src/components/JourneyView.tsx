// A journey's page (SPEC §8.1, §9.2 and §10), top to bottom: the strip "TRAINS TO CHECK" with Swap
// and Change; the time fetched and Check again; the verdict; Share ("Copy a link to this journey"),
// straight under the verdict it quotes; "The next hour" with "The following three hours" beside it
// on a computer (John, November 24th 2026; before that, "The next four hours" and "Platforms": see
// git history before the merge of `claude/ecstatic-dijkstra-w0herd`); the quote of the day; "The last two hours" across the full
// width; "The days ahead" (DaysAhead.tsx); "The last week"; Arrivals; Exits; Fact of the Journey.
import { useKeepPlace } from '../lib/keepPlace.ts'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { analyse, type Analysis } from '../lib/analyse.ts'
import { fetchDays, fetchLive } from '../lib/load.ts'
import { forJourney } from '../lib/incidents.ts'
import { hashOf, remember, type Journey } from '../lib/route.ts'
import { useIsNarrow } from '../lib/responsive.ts'
import { NO_RECORD_AT, arrivals, listShareWords, platformsPicture, arrivalsPicture, boardSummary, type ListPicture, type PicRow, Cap, num, companyName, standIn, closedShare, CHECKING_WORK, closedVerdict, maybeShare, maybeVerdict, uncheckedVerdict, workUntil, dayName, disruptionAdvice, lastTwoLines, shareWords, t12, verdict, type NextFour, type Line } from '../lib/sentences.ts'
import { answerImage, deliverImage, isTouch, listFileName, listImage, shareText } from '../lib/share.ts'
import { nameOf } from '../lib/stations.ts'
import { toPlatform, type Fix, type Links } from '../lib/toPlatform.ts'
import type { ExitsTable } from '../lib/exits.ts'
import { Chooser } from './Chooser.tsx'
import { Icon } from './Icon.tsx'
import { WaysRound } from './WaysRound.tsx'
import { useNetwork, useWhyNone } from '../lib/useNetwork.ts'
import { DaysAhead, type DaysState } from './DaysAhead.tsx'
import { LastWeek } from './LastWeek.tsx'
import { FactCard, QuoteCard } from './Tail.tsx'
import { Connection } from './Connection.tsx'
import { Exits } from './Exits.tsx'
import { MyTrain } from './MyTrain.tsx'
import { forget, keep, keptFor, keptOf, viewOfHash, viewSuffix, type View } from '../lib/myTrain.ts'
import { BoxShare } from './BoxShare.tsx'
import { firstPanel, firstShare, lateShare, laterPanel, laterShare, topShare } from '../lib/windows.ts'


type State = { s: 'loading' } | { s: 'ok'; a: Analysis } | { s: 'failed'; why: string }

// The page's own title, as in index.html (search, stage 5).
const HOME_TITLE = 'Trainchecker – free train delays and disruption checker'

// When the live boards can't be had (agreed by John, November 17th 2026).
const FAILED: Record<string, string> = {
  unknown: 'National Rail doesn’t recognise one of these stations. Please choose again.',
  same: 'Please choose two different stations.',
  unavailable: 'Sorry, National Rail’s live departures couldn’t be reached just now. Please try again in a minute.',
}

/** Share for one of the lists, inside its fold: a picture of the list in the dark colours with a
 *  sentence and the link (John, November 19th 2026); the words alone when there's no list. */
function ListShare({ a, kind, prose }: { a: Analysis; kind: 'platforms' | 'arrivals'; prose: string }) {
  const [status, setStatus] = useState('')
  const touch = isTouch()
  const go = async () => {
    setStatus('')
    const pic = kind === 'platforms' ? platformsPicture(a) : arrivalsPicture(a)
    const w = pic ? pic.words : listShareWords(a, kind, prose)
    const words = { title: w.title, text: w.text, url: `${location.origin}/${w.hash}` }
    const r = pic ? await deliverImage(listImage(pic), listFileName(kind, w.hash), words) : await shareText(words)
    setStatus(r === 'copied' ? 'Copied' : r === 'saved' ? 'Saved as a picture' : r === 'failed' ? 'Sorry, this browser wouldn’t copy it.' : '')
  }
  const what = kind === 'platforms' ? 'these trains' : 'these arrivals'
  return (
    <div className="share-row in-fold">
      <button type="button" className="btn btn-secondary" onClick={go}><Icon name={touch ? 'share' : 'copy'} /> {touch ? `Share ${what}` : `Copy ${what}`}</button>
      <span className="share-status" role="status">{status}</span>
    </div>
  )
}

/** "am" or "pm" said once in a run of times, again only when it changes; on the hour it stays
 *  ("9pm"), as elsewhere (John, November 18th 2026). */
function onceAmPm(times: string[]): string[] {
  let last = ''
  return times.map((t) => {
    if (t === 'midday' || t === 'midnight') { last = t === 'midday' ? 'pm' : 'am'; return t }
    const m = t.match(/^(.*?)(am|pm)$/)
    if (!m) return t
    const out = t.includes('.') && last === m[2] ? m[1] : t
    last = m[2]
    return out
  })
}

/** The two lists laid out as the share pictures are, in the page's own colours (John, November
 *  19th 2026, option B). A simple one-platform list, with nothing to say about any train, is a
 *  line of times with dots instead. */
// Directions to a platform (John, November 24th 2026, option A): tap a platform on the Platforms
// board for a rough location guide, from the exits table read the other way round (lib/toPlatform.ts).
export type Dirs = (platform: string) => string[] | null

export function useDirs(crs: string): Dirs | null {
  const [got, setGot] = useState<{ t: ExitsTable; l: Record<string, Links>; f: Record<string, Fix> } | null>(null)
  useEffect(() => {
    if (!crs) return
    let current = true
    Promise.all([import('../data/exits.json'), import('../data/platform-links.json'), import('../data/to-platform.json')])
      .then(([t, l, f]) => current && setGot({ t: t.default as unknown as ExitsTable, l: l.default as unknown as Record<string, Links>, f: f.default as unknown as Record<string, Fix> }), () => {})
    return () => { current = false }
  }, [crs])
  const e = crs ? got?.t[crs] : undefined
  return e ? (pl: string) => toPlatform(e, pl, got!.l[crs], got!.f[crs]) : null
}

/** The directions only when at least one platform on the board has a guide, so "Tap a platform…" isn't offered over
 *  badges that do nothing (John, December 5th 2026: Manchester Airport, whose map names its platforms "1a", "1b"…). */
function guided(dirs: Dirs | null, pic: ListPicture | null | undefined): Dirs | null {
  if (!dirs || !pic) return null
  const pls = pic.one ? [pic.one] : pic.rows.map((r) => r.platform).filter((x): x is string => !!x)
  return pls.some((pl) => dirs(pl)) ? dirs : null
}

/** Where the boards' directions are for: the station they're at, for the Share (mock-up, November 25th 2026). */
export type At = { station: string; hash: string; taken: string }

export function DirLines({ lines, pl, at }: { lines: string[]; pl?: string; at?: At }) {
  const box = <div className="pdirs" aria-live="polite">{lines.map((l, i) => <p key={i}>{l}</p>)}</div>
  if (!at || !pl) return box
  // Share just below the box, on a line of its own (John, November 25th 2026).
  return (
    <div className="pdirs-block">
      {box}
      <BoxShare taken={at.taken} w={{
        kicker: 'PLATFORM GUIDE', heading: `Getting to platform ${pl} at ${at.station}`, text: lines.join(' '), paras: lines,
        sent: `Here’s how to find platform ${pl} at ${at.station}, from Trainchecker.`, what: 'these directions',
        file: `trainchecker-platform-${pl}-${at.hash.slice(1)}.png`, hash: at.hash,
      }} />
    </div>
  )
}

/** The platform badge is a button; its directions open under it (John, option A). */
function TapBadge({ pl, open, onTap }: { pl: string; open: boolean; onTap: () => void }) {
  return (
    <button type="button" className={`badge tapbadge${open ? ' on' : ''}`} aria-expanded={open} aria-label={`How to get to platform ${pl}`} onClick={onTap}>
      {pl}<Icon name="down" />
    </button>
  )
}

// With the options, the hint says what a tap does (Claude’s drafts, agreed by John, December 16th 2026; the first shortened by John for phones the same day).
const actHint = (pic: ListPicture, guide: boolean, act?: Act | null) => !act ? tapHint(pic)
  : guide ? 'Tap a train to select it or find its platform.' : 'Tap a train to select it.'
const tapHint = (pic: ListPicture) => pic.one ? `Tap “${pic.one}” for a rough platform location guide.` : 'Tap a platform for a rough location guide.'
const coachWords = (n: number) => `${n} ${n === 1 ? 'coach' : 'coaches'}`

/** Tapping a train on All trains's boards (John, December 16th 2026, option A; design/board-actions/README.md): a row of
 *  buttons under it, "This is my train", "Track this train" and, with a platform guide, "Find platform 13", the guide
 *  opening under them. Choosing opens My train or Tracking with that train; Back returns to All trains. */
export type Act = { pick: (id: string, v: 'train' | 'track') => void }

function RowActs({ act, id, pl, lines, at }: { act: Act; id: string; pl?: string; lines: string[] | null; at?: At }) {
  const [dirs, setDirs] = useState(false)
  return (
    <div className="bacts" onClick={(e) => e.stopPropagation()}>
      <div className="bacts-row">
        <button type="button" className="btn btn-secondary" onClick={() => act.pick(id, 'train')}><Icon name="train" /> This is my train</button>
        <button type="button" className="btn btn-secondary" onClick={() => act.pick(id, 'track')}>Track this train</button>
        {lines && pl && <button type="button" className={`btn btn-secondary${dirs ? ' on' : ''}`} aria-expanded={dirs} onClick={() => setDirs(!dirs)}>Find platform {pl}</button>}
      </div>
      {dirs && lines && pl && <DirLines lines={lines} pl={pl} at={at} />}
    </div>
  )
}

/** The trains as a board. Coaches (John, November 27th 2026): the count from the departure board, small under
 *  the platform (or where the badge would be when they all share one, or under the time in a tile); only in the
 *  first panel (`noCoaches` for the later one) and only once a train has a platform. With one platform for all,
 *  a phone says "All from platform [3]" on its own line, the tap hint and the directions under it (the heading
 *  row read as one sentence: "EXPECTED TO LEAVE ALL FROM PLATFORM"); a computer keeps it in the heading row. */
export function Board({ p, dirs, at, hint, noCoaches, act }: { p: ListPicture; dirs?: Dirs | null; at?: At; hint?: string; noCoaches?: boolean; act?: Act | null }) {
  const [openRow, setOpenRow] = useState<string | null>(null)
  const arr = p.rows.some((r) => r.arr)
  // A late arrival in the late colour, not bold (John, November 29th 2026).
  const arrCls = (r: PicRow) => (r.arrLate ? 'arrt late' : 'arrt')
  const tap = dirs ?? null
  const toggle = (k: string) => setOpenRow(openRow === k ? null : k)
  const second = p.rows.some((r) => r.platform || r.noPlat)
  const simple = !!p.one && p.rows.every((r) => !r.mid && !r.late)
  const count = (r: PicRow) => (!noCoaches && r.coaches && (r.platform || p.one) ? r.coaches : 0)
  const oneBadge = () => tap && tap(p.one!) ? <TapBadge pl={p.one!} open={openRow === 'one'} onTap={() => toggle('one')} /> : <span className="badge">{p.one}</span>
  return (
    <div className="board" role={simple ? undefined : 'table'}>
      {simple ? (
        // Even columns on a computer, a tile for each time on a phone (John, November 19th 2026).
        <div className="simple">
          <p className="shead">All from platform {oneBadge()}</p>
          {hint && <p className="ptaphint on-phone">{hint}</p>}
          {tap && openRow === 'one' && <DirLines lines={tap(p.one!)!} pl={p.one!} at={at} />}
          <div className="stimes" role="list">{onceAmPm(p.rows.map((r) => r.time)).map((t, i) => { const c = count(p.rows[i]); const inner = <>{t}{arr && p.rows[i].arr ? <span className={`tarr ${arrCls(p.rows[i])}`}><Icon name="right" /> {p.rows[i].arr}</span> : null}{c ? <span className="tcoach">{coachWords(c)}</span> : null}</>
            return act && p.rows[i].id ? <button type="button" key={i} role="listitem" className={`stile${openRow === String(i) ? ' on' : ''}`} aria-expanded={openRow === String(i)} onClick={() => toggle(String(i))}><b>{inner}</b></button> : <b key={i} role="listitem">{inner}</b> })}</div>
          {act && openRow !== null && openRow !== 'one' && p.rows[Number(openRow)]?.id && (
            <div className="stile-acts"><p className="small muted">The {p.rows[Number(openRow)].time === '?' ? 'delayed train' : `${p.rows[Number(openRow)].time} train`}:</p>
              <RowActs key={openRow} act={act} id={p.rows[Number(openRow)].id!} pl={p.one!} lines={tap ? tap(p.one!) : null} at={at} /></div>
          )}
        </div>
      ) : <>
      {p.one && <>
        <p className="one-line">All from platform {oneBadge()}</p>
        {hint && <p className="ptaphint on-phone">{hint}</p>}
        {tap && openRow === 'one' && <div className="on-phone one-dirs"><DirLines lines={tap(p.one)!} pl={p.one} at={at} /></div>}
      </>}
      {/* With arrival times (John, November 29th 2026, option C): "Leaves → expected in". */}
      <div className={[p.one ? 'bhead has-one' : 'bhead', arr ? 'arr-C' : ''].join(' ')} role="row">
        <span role="columnheader">{arr ? <>Leaves <Icon name="right" /> expected in</> : p.heads[0]}</span>
        {/* Arrivals with platforms (November 25th 2026): "From Reading" over the trains, the platform on the right. */}
        {p.heads[2] && <span role="columnheader">{p.heads[1]}</span>}
        {p.one
          ? <span className={p.heads[2] ? 'bone b3' : 'bone'} role="columnheader">All from platform {oneBadge()}</span>
          : p.heads[2] ? (second && <span role="columnheader" className="bright">{p.heads[2]}</span>)
          : <span role="columnheader" className={second ? 'bright' : ''}>{p.heads[1]}</span>}
      </div>
      {tap && p.one && openRow === 'one' && <div className="on-computer"><DirLines lines={tap(p.one)!} pl={p.one} at={at} /></div>}
      {p.rows.map((r, i) => {
        const c = count(r)
        const can = !!(act && r.id)
        const plat = r.platform && !p.one ? (can
            ? <span role="cell" className="bcell"><span className={`badge tapbadge${openRow === String(i) ? ' on' : ''}`}>{r.platform}<Icon name="down" /></span></span>
            : tap && tap(r.platform)
            ? <span role="cell" className="bcell"><TapBadge pl={r.platform} open={openRow === String(i)} onTap={() => toggle(String(i))} /></span>
            : <span className="badge" role="cell">{r.platform}</span>)
          : r.noPlat && !p.one ? <span className={`bnoplat${can ? ' tapnoplat' : ''}${can && openRow === String(i) ? ' on' : ''}`} role="cell">not yet{can && <Icon name="down" />}</span>
          // One platform for all, said at the top: the count stands where the badge would be.
          : c && p.one ? <span className="bcoaches bstack" role="cell">{coachWords(c)}</span> : null
        return (
        <div key={i} className={[(tap || can) && openRow === String(i) ? 'brow open' : 'brow', arr ? 'arr-C' : '', can ? 'tappable' : ''].join(' ')} role="row"
          {...(can ? { tabIndex: 0, 'aria-expanded': openRow === String(i), onClick: () => toggle(String(i)), onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(String(i)) } } } : {})}>
          <span className={r.time === '?' ? 'bt q' : 'bt'} role="cell">{r.time}{arr && r.arr && <span className={`btarr ${arrCls(r)}`}><Icon name="right" />{r.arr}</span>}</span>
          <span className="bmid" role="cell">
            {r.mid && <span>{r.mid}</span>}
            {r.late && <span className={r.arrow ? 'blate own' : 'blate'}>{r.mid && !r.arrow && <span className="bsep" aria-hidden="true">{'\u00a0· '}</span>}{r.arrow && <span className="barrow"><Icon name="left" /></span>}{r.late.split(/(?<=,) /).map((x, j) => <span key={j} className="nw">{j ? ' ' : ''}{x}</span>)}</span>}
          </span>
          {c && plat && !p.one ? <span className="bstack">{plat}<span className="bcoaches">{coachWords(c)}</span></span> : plat}
          {!can && tap && r.platform && openRow === String(i) && <DirLines lines={tap(r.platform)!} pl={r.platform} at={at} />}
          {can && openRow === String(i) && (() => { const pl = r.platform ?? p.one ?? undefined; return <RowActs act={act!} id={r.id!} pl={pl} lines={tap && pl ? tap(pl) : null} at={at} /> })()}
        </div>
        )
      })}
      </>}
      {p.note && <p className="tafter">{p.note}</p>}
    </div>
  )
}

/** Arrivals at B, after the last week: a sentence first, then the board folded under "Show the
 *  arrivals" (John, November 19th 2026, option B; the sentence is Claude's draft). */
export function Arrivals({ a, title = 'More arrivals', act }: { a: Analysis; title?: string; act?: Act | null }) {
  const x = arrivals(a)
  const pic = arrivalsPicture(a)
  if (!pic) return (
    <section className="card sec block">
      <h3>{title}</h3>
      <p>{x.text}</p>
    </section>
  )
  const known = pic.rows.filter((r) => r.time !== '?').length
  const limited = pic.words.text.startsWith('The first ten')
  const count = !known ? '' : pic.note ? (known === 1 ? 'Trainchecker can see one train expected in the next hour.' : `Trainchecker can see ${num(known)} trains expected in the next hour.`)
    : limited ? 'More than ten trains are expected in the next hour.'
    : known === 1 ? 'One train is expected in the next hour.' : `${Cap(num(known))} trains are expected in the next hour.`
  const late = boardSummary(pic.rows, 'arrive')
  const say = known ? [count, limited && late ? `Of the first ten, ${late[0].toLowerCase()}${late.slice(1)}` : late].filter(Boolean).join(' ') : x.prose
  return (
    <section className="card sec block">
      <h3>{title}</h3>
      <p>{say}</p>
      <details className="advice arrivals-fold">
        <summary>{x.heading} <Icon name="down" /></summary>
        {act && <p className="ptaphint">{actHint(pic, false, act)}</p>}
        <Board p={pic} act={act} />
        {known > 0 && x.after && <p className="tafter">{x.after.replace(/ ?Trains that left .*$/, '')}</p>}
        <ListShare a={a} kind="arrivals" prose={x.text} />
      </details>
    </section>
  )
}

function Trains({ n, share }: { n: NextFour; share?: ListPicture | null }) {
  const narrow = useIsNarrow(720)
  if (!n.rows.length) return null
  return (
    <details className="advice trains-fold">
      <summary>{n.fold} <Icon name="down" /></summary>
      {/* Each train: "Cancelled" (or how late) and, on the same line in the explanation's font,
          why and the company (John, November 18th 2026). */}
      {narrow ? n.rows.map((r, i) => (
        <div key={i} className={`trow t-${r.status}`}>
          <div className="top"><span className="time">{r.time} to {r.dest}</span></div>
          <p><span className="what">{r.what}</span><span className="why">{r.why}</span></p>
        </div>
      )) : (
        <table className="trains">
          <thead><tr><th>Leaves</th><th>To</th><th>What's happening</th></tr></thead>
          <tbody>
            {n.rows.map((r, i) => (
              <tr key={i} className={`t-${r.status}`}>
                <td>{r.time}</td>
                <td>{r.dest}</td>
                <td><span className="what">{r.what}</span><span className="why">{r.why}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {share && <PicShare pic={share} what={n.rows.length === 1 ? 'this train' : 'these trains'} file="not-on-time" />}
    </details>
  )
}

/** "The next hour" (or "The next three trains"), first: every train in it with its platform or "not yet",
 *  folded (John, November 24th 2026; it replaced "The next four hours" and "Platforms"). */
function FirstPanel({ a, act }: { a: Analysis; act?: Act | null }) {
  const f = firstPanel(a)
  const pic = f.picture
  const dirs = guided(useDirs(pic && pic.rows.some((r) => r.platform) ? a.fromCrs : ''), pic)
  const k = pic?.rows.length ?? 0
  return (
    <section className="card sec">
      <h3>{f.heading}</h3>
      {/* One paragraph (John, November 24th 2026). */}
      <p className="lead">{f.lines.join(' ')}</p>
      {f.platLine && <p>{f.platLine}</p>}
      {(pic || f.cancelled) && (
        <details className="advice trains-fold">
          <summary>{k === 1 ? 'Show the train and its platform' : 'Show the trains and platforms'} <Icon name="down" /></summary>
          {pic && (dirs || act) && <p className={pic.one ? 'ptaphint on-computer' : 'ptaphint'}>{actHint(pic, !!dirs, act)}</p>}
          {pic && <Board p={pic} dirs={dirs} act={act} hint={dirs || act ? actHint(pic, !!dirs, act) : undefined} at={{ station: a.from, hash: `#${a.fromCrs}-${a.toCrs}`, taken: a.taken }} />}
          {f.cancelled && <p className="tafter">{f.cancelled}</p>}
          {(() => { const sp = firstShare(a); return sp && <PicShare pic={sp} what="these trains" file="next-hour" /> })()}
        </details>
      )}
    </section>
  )
}

/** "The following three hours" (or "Later"): the rest of the four hours, the trains that aren't on time
 *  folded ("the bad news"), then every train with its platform or "not yet" ("everything", John). */
function LaterPanel({ a, act }: { a: Analysis; act?: Act | null }) {
  const l = laterPanel(a)
  const pic = l.picture
  const dirs = guided(useDirs(pic && pic.rows.some((r) => r.platform) ? a.fromCrs : ''), pic)
  return (
    <section className="card sec">
      <h3>{l.heading}</h3>
      <p className="lead">{l.lines.join(' ')}</p>
      {l.next && <Trains n={l.next} share={lateShare(a)} />}
      {l.platLine && <p>{l.platLine}</p>}
      {pic && (
        <details className="advice trains-fold">
          <summary>{pic.rows.length === 1 ? 'Show the train and its platform' : 'Show the trains and platforms'} <Icon name="down" /></summary>
          {(dirs || act) && <p className={pic.one ? 'ptaphint on-computer' : 'ptaphint'}>{actHint(pic, !!dirs, act)}</p>}
          <Board p={pic} dirs={dirs} act={act} noCoaches hint={dirs || act ? actHint(pic, !!dirs, act) : undefined} at={{ station: a.from, hash: `#${a.fromCrs}-${a.toCrs}`, taken: a.taken }} />
          {l.cancelled && <p className="tafter">{l.cancelled}</p>}
          {(() => { const sp = laterShare(a); return sp && <PicShare pic={sp} what="these trains" file="later" /> })()}
        </details>
      )}
    </section>
  )
}

/** Share for a panel's board: its picture with the words and the journey's link (house style §17). */
function PicShare({ pic, what, file }: { pic: ListPicture; what: string; file: string }) {
  const [status, setStatus] = useState('')
  const touch = isTouch()
  const go = async () => {
    setStatus('')
    const w = pic.words
    const r = await deliverImage(listImage(pic), `trainchecker-${file}-${w.hash.slice(1)}.png`, { title: w.title, text: w.text, url: `${location.origin}/${w.hash}` })
    setStatus(r === 'copied' ? 'Copied' : r === 'saved' ? 'Saved as a picture' : r === 'failed' ? 'Sorry, this browser wouldn’t copy it.' : '')
  }
  return (
    <div className="share-row in-fold">
      <button type="button" className="btn btn-secondary" onClick={go}><Icon name={touch ? 'share' : 'copy'} /> {touch ? `Share ${what}` : `Copy ${what}`}</button>
      <span className="share-status" role="status">{status}</span>
    </div>
  )
}

function ShareJourney({ a, text, lines, kind }: { a: Analysis; text?: string; lines: Line[]; kind: string }) {
  const [status, setStatus] = useState('')
  const touch = isTouch()
  const go = async () => {
    setStatus('')
    const w = shareWords(a)
    // On a phone, a picture of the verdict's box, with a soft opening and the words that open the next
    // hour (John, November 29th 2026); a computer still copies the words and the link. The line pointing
    // to "Disruption now" below is left out of the picture, as there's nothing below it there.
    const top = !text && touch ? topShare(a) : null
    const paras = lines.filter((l) => l.text !== disruptionAdvice).map((l) => (l.bold ?? '') + l.text)
    const r = top
      ? await deliverImage(answerImage({ kicker: 'HOW THE TRAINS ARE DOING', heading: `${a.from} to ${a.to}`, text: paras.join(' '), paras, lead: lines[0]?.bold, edge: kind, when: `${dayName(new Date(a.taken))}, ${t12(a.now)}` }),
        `trainchecker-${top.hash.slice(1)}.png`, { title: top.title, text: top.text, url: `${location.origin}/${top.hash}` })
      : await shareText({ title: w.title, text: text ?? w.text, url: `${location.origin}/${w.hash}` })
    setStatus(r === 'copied' ? 'Copied' : r === 'saved' ? 'Saved as a picture' : r === 'failed' ? 'Sorry, this browser wouldn’t copy it.' : '')
  }
  return (
    <div className="share-row under-verdict">
      <button type="button" className="btn btn-secondary" onClick={go}><Icon name={touch ? 'share' : 'copy'} /> {touch ? 'Share this journey' : 'Copy a link to this journey'}</button>
      <span className="share-status" role="status">{status}</span>
    </div>
  )
}

export function JourneyView({ journey, view: asked }: { journey: Journey; view: View | null }) {
  // Three views of the journey (John, December 4th 2026; design/my-train/README.md): All trains, My train and Tracking
  // someone's train, switched under the journey. The address names the view (#RDG-PAD/mytrain); with none named, a train
  // chosen here in the last few hours (kept on this device) opens its view again, otherwise All trains.
  const jh = hashOf(journey)
  const [kept] = useState(() => keptFor(jh))
  const [view, setView] = useState<View>(() => asked ?? kept?.view ?? 'route')
  // A view named in the address later (a link to #RDG-PAD/mytrain from this journey's own page) is followed.
  const [prevAsked, setPrevAsked] = useState(asked)
  // Back from a view opened from the boards (no view in the address): All trains again.
  if (asked !== prevAsked) { setPrevAsked(asked); setView(asked ?? 'route') }
  const backTo = useRef<{ y: number; open: number[] } | null>(null)
  // Back and Forward within the journey: the view the address names (App only hears changes of journey, as the boards'
  // step is added with pushState, which sends no hashchange).
  // A view reopened from this device (no view in the address) is named in it, so Back from another view returns to it.
  useEffect(() => {
    if (!asked && kept && !viewOfHash(location.hash)) history.replaceState(null, '', `${location.pathname}${location.search}${jh}${viewSuffix(kept.view)}`)
  // Only when the page opens.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    const onPop = () => setView(viewOfHash(location.hash) ?? 'route')
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  useEffect(() => {
    const b = backTo.current
    if (view !== 'route' || !b) return
    backTo.current = null
    requestAnimationFrame(() => {
      const ds = document.querySelectorAll('details')
      b.open.forEach((i) => { if (ds[i]) ds[i].open = true })
      requestAnimationFrame(() => window.scrollTo(0, b.y))
    })
  }, [view])
  const [myId, setMyId] = useState<string | null>(() => keptOf(jh, 'train')?.id ?? null)
  const [trackId, setTrackId] = useState<string | null>(() => keptOf(jh, 'track')?.id ?? null)
  const choose = (v: 'train' | 'track') => (id: string | null) => {
    (v === 'train' ? setMyId : setTrackId)(id)
    if (id) keep(jh, v, id)
    else forget(jh, v)
    // Choosing a train, or "Not this train?", goes to the top of the page, as switching views does: chosen from further
    // down the list, the page stayed where it was and the panel's time and platform were off the top of the screen
    // (John, December 4th 2026).
    window.scrollTo(0, 0)
  }
  const [state, setState] = useState<State>({ s: 'loading' })
  // Back to the same section, with the same folds open, after a refresh (John, November 26th 2026).
  useKeepPlace(hashOf(journey), state.s === 'ok')
  // "Check again" keeps the page showing (and the last week's answer, and any open folds) while it
  // asks again (fresh look 6.1, John, November 18th 2026).
  const [refreshing, setRefreshing] = useState(false)
  const [refreshFailed, setRefreshFailed] = useState(false)
  const [changing, setChanging] = useState(false)
  // Asked when the page opens, and again with each "Check again" (round).
  const [round, setRound] = useState(0)
  // National Rail's incidents, asked at the same time as the trains (the verdict uses them too).
  const [days, setDays] = useState<DaysState>({ s: 'loading' })
  useEffect(() => {
    let current = true
    fetchDays().then((d) => current && setDays({ s: 'ok', d }), () => current && setDays((old) => (old.s === 'ok' ? old : { s: 'failed' })))
    return () => { current = false }
  }, [round])
  useEffect(() => {
    let current = true
    fetchLive(journey.from, journey.to).then(
      (snap) => {
        if (!current) return
        const a = analyse(snap)
        // Not kept in Recent when there's no direct train either way in the six hours (fresh look 3.2).
        if (a.ahead.length || a.past.length) remember({ ...journey, label: `${a.from} to ${a.to}` })
        setState({ s: 'ok', a })
        setRefreshing(false); setRefreshFailed(false)
      },
      (e) => {
        if (!current) return
        setRefreshing(false)
        // A failed "Check again" keeps the figures already shown, and says so.
        setState((old) => { if (old.s === 'ok') { setRefreshFailed(true); return old } return { s: 'failed', why: (e as Error).message } })
      },
    )
    return () => { current = false }
  }, [journey, round])
  const load = () => {
    if (state.s === 'ok') { setRefreshing(true); setRefreshFailed(false) } else { setState({ s: 'loading' }); setDays({ s: 'loading' }) }
    setRound(round + 1)
  }
  // The same, for the "Check again" beside Message home's and Connections' Share (John, November 26th 2026).
  const again = { again: load, busy: refreshing, failed: refreshFailed, at: state.s === 'ok' ? t12(state.a.now) : '' }
  // The tab names the journey (fresh look 7.2), and goes back to index.html's title afterwards.
  const titleFrom = state.s === 'ok' ? state.a.from : nameOf(journey.from), titleTo = state.s === 'ok' ? state.a.to : nameOf(journey.to)
  useEffect(() => {
    document.title = `${titleFrom} to ${titleTo} – Trainchecker`
    return () => { document.title = HOME_TITLE }
  }, [titleFrom, titleTo])

  const a = state.s === 'ok' ? state.a : null
  const none = a?.verdict === 'none'
  const net = useNetwork(none)
  // With no train: why, and any work closing a line this journey is on without naming it (whyNone()).
  const why = useWhyNone(none && days.s === 'ok' ? days.d : null, { fromCrs: a?.fromCrs ?? '', toCrs: a?.toCrs ?? '', from: a?.from ?? '', to: a?.to ?? '' }, !a?.lastGone, net)
  const fromName = a ? a.from : nameOf(journey.from), toName = a ? a.to : nameOf(journey.to)
  const strip = (
    <>
      <section className="card strip mt-strip">
        <div><div className="card-kicker">Trains to check</div><h2>{fromName} to {toName}</h2></div>
        <div className="acts">
          <a className="btn btn-ghost" href={hashOf({ from: journey.to, to: journey.from })}><Icon name="swap" /> Swap</a>
          <button type="button" className="btn btn-ghost" aria-expanded={changing} onClick={() => setChanging(!changing)}>Change</button>
        </div>
      </section>
      {changing && <Chooser journey={journey} onClose={() => setChanging(false)} />}
    </>
  )

  if (state.s === 'loading') {
    // The quote flashed up while the trains loaded; now the line and pale outlines of the page to
    // come (John, November 25th 2026, option B).
    return <>{strip}<p className="dateline muted" role="status"><span className="spinner" aria-hidden="true"></span>Asking National Rail for the trains…</p>
      {<div className="skel" aria-hidden="true">
        <section className="card verdict"><span className="sk" style={{ width: '70%' }}></span><span className="sk" style={{ width: '45%' }}></span></section>
        <div className="grid">
          {[0, 1].map((k) => <section key={k} className="card sec"><span className="sk sk-h"></span><span className="sk"></span><span className="sk"></span><span className="sk" style={{ width: '60%' }}></span></section>)}
        </div>
      </div>}</>
  }
  if (state.s === 'failed') {
    return (
      <>
        {strip}
        <section className="card load-failed" role="alert">
          <p>{FAILED[state.why] ?? FAILED.unavailable}</p>
          {state.why === 'unavailable' && <button type="button" className="btn btn-secondary" onClick={load}><Icon name="refresh" /> Try again</button>}
        </section>
        {state.why !== 'unavailable' && !changing && <Chooser journey={journey} />}
        <QuoteCard />
      </>
    )
  }

  const an = state.a
  const named = { fromCrs: an.fromCrs, toCrs: an.toCrs, from: an.from, to: an.to, route: an.route }
  const v = verdict(an)
  const journeyNames = why?.journey.closes ? { ...named, closes: why.journey.closes } : named
  const mine = days.s === 'ok' ? forJourney(days.d, journeyNames) : null
  // The line closed today (John, November 18th 2026): with no train in the next four hours, say
  // so rather than "We can't find a direct train". And with "Be prepared", point to National
  // Rail's advice when it lists disruption now.
  // Read from the advice too, when the headline doesn't say, and "may be because of engineering work" when we can't be
  // sure (December 28th 2026: Reading and Twyford to London Paddington).
  const daysNow = days.s === 'ok' ? new Date(days.d.taken) : null
  const shut = why?.shut ?? null
  const closed = shut && shut.how !== 'maybe' ? shut.how : null
  if (shut && closed) {
    v.kind = 'prepared'
    const until = workUntil(shut.item, daysNow!)
    v.lines = [...closedVerdict(closed, an.from, an.to), ...(until ? [{ text: until }] : [])]
  } else if (shut) v.lines = maybeVerdict(shut.item, an.from, an.to)
  else if (v.kind === 'none' && !an.lastGone && days.s === 'failed') v.lines = uncheckedVerdict(an.from, an.to)
  else if (v.kind === 'prepared' && mine?.now.length) v.lines = [...v.lines, { text: disruptionAdvice }]
  const taken = new Date(an.taken)
  const elizabeth = [...an.ahead, ...an.past].some((s) => /Elizabeth/i.test(s.operator))
  // Where National Rail's record leaves the Elizabeth Line out at an end (Paddington, Bond Street):
  // measured to the nearest station it covers instead (John, November 18th 2026). Every train on the
  // Elizabeth Line: just that; other companies' trains too (Twyford to Paddington): those to the
  // real end, and the Elizabeth Line to the stand-in. With no stand-in, every train on the
  // Elizabeth Line: "Sorry, …" at once.
  const allTrains = [...an.ahead, ...an.past]
  const endOut = [an.fromCrs, an.toCrs].some((c) => NO_RECORD_AT.includes(c))
  const allEliz = allTrains.length > 0 && allTrains.every((s) => /Elizabeth/i.test(s.operator))
  const stand = endOut && elizabeth ? standIn(an) : null
  const noRecord = allEliz && endOut && !stand
  const otherCos = [...new Set(allTrains.filter((s) => !/Elizabeth/i.test(s.operator)).map((s) => s.operator))]
  const others = stand && !allEliz ? { company: otherCos.length === 1 ? companyName(otherCos[0]) : null } : null
  const dateline = (
    <div className="dateline">
      <p className="muted">{dayName(taken)}, {t12(an.now)}. Live from National Rail.</p>
      <button type="button" className="btn btn-ghost" onClick={load} disabled={refreshing}>
        {refreshing ? <><span className="spinner" aria-hidden="true"></span>Checking…</> : <><Icon name="refresh" /> Check again</>}
      </button>
      {refreshFailed && <p className="muted small" role="status">Sorry, National Rail couldn’t be reached just now, so these are the figures from before.</p>}
    </div>
  )
  const verdictCard = (
    <>
      <section className={`card verdict state-${v.kind}`}>
        {v.lines.map((l, i) => <p key={i}>{l.bold && <b>{l.bold}</b>}{l.text}</p>)}
      </section>
      <ShareJourney a={an} text={closed ? closedShare(closed, an) : shut ? maybeShare(shut.item, an) : undefined} lines={v.lines} kind={v.kind} />
    </>
  )
  // No train found, and National Rail's engineering work not in yet: wait for it, so "We can't find a direct train" doesn't
  // show for a moment first (December 28th 2026).
  if (v.kind === 'none' && (days.s === 'loading' || (days.s === 'ok' && net === 'loading'))) {
    return <>{strip}{dateline}<section className="card verdict" role="status"><p className="muted"><span className="spinner" aria-hidden="true"></span>{CHECKING_WORK}</p></section></>
  }
  const ways = shut && <WaysRound c={shut} from={an.fromCrs} to={an.toCrs} now={daysNow!} />
  // Perhaps because of engineering work: its advice, then the boxes to try another journey.
  if (shut && !closed) {
    return (
      <>
        {strip}
        {dateline}
        {verdictCard}
        {ways}
        <div id="days-ahead"><DaysAhead days={days} journey={journeyNames} /></div>
        {!changing && <Chooser journey={journey} />}
        <QuoteCard />
      </>
    )
  }
  // No direct train at all: no views to switch between, just the boxes to try another and the quote.
  if (an.verdict === 'none' && !closed && !an.lastGone) {
    return (
      <>
        {strip}
        {dateline}
        {verdictCard}
        {!changing && <Chooser journey={journey} />}
        <QuoteCard />
      </>
    )
  }
  // The switch adds a step to the browser's history too, so Back always returns to the previous view, as it does after
  // choosing a train on the boards (fresh look 2.7, December 16th 2026; it used to leave the journey).
  const go = (to: View) => {
    if (to !== view) {
      setView(to)
      history.pushState(null, '', `${location.pathname}${location.search}${jh}${viewSuffix(to)}`)
    }
    window.scrollTo(0, 0)
  }
  // "Their advice is here" in the other two views: All trains, at The days ahead (John, December 4th 2026).
  const toAdvice = () => {
    go('route')
    requestAnimationFrame(() => document.getElementById('days-ahead')?.scrollIntoView())
  }
  const sw = (
    <div className="mt-switch two" role="tablist" aria-label="What to show">
      <button type="button" role="tab" aria-selected={view === 'route'} className={view === 'route' ? 'on' : ''} onClick={() => go('route')}>All trains</button>
      <button type="button" role="tab" aria-selected={view === 'train'} className={view === 'train' ? 'on' : ''} onClick={() => go('train')}><Icon name="train" /> My train</button>
      <button type="button" role="tab" aria-selected={view === 'track'} className={view === 'track' ? 'on' : ''} onClick={() => go('track')}>Tracking someone’s train</button>
    </div>
  )
  // The line closed and no train in the last two hours either: nothing to choose, so no switch, and All trains even when the
  // address names another view (John, December 28th 2026). With a train that left before, it may still be on its way.
  const noViews = !!closed && !an.lastGone
  if (view !== 'route' && !noViews) {
    const id = view === 'train' ? myId : trackId
    return (
      <>
        {strip}
        {sw}
        <MyTrain key={view} a={an} days={days} again={again} mode={view} mineId={id} setMineId={choose(view)} top={dateline} closed={closed} toAdvice={toAdvice} />
      </>
    )
  }
  // A train tapped on the boards chosen as My train or tracked, and that view opened (John, December 16th 2026). Unlike
  // the switch, it adds a step to the browser's history, so Back returns to All trains, to the same place with the same
  // boards open.
  const act: Act = { pick: (id, v) => {
    backTo.current = { y: window.scrollY, open: [...document.querySelectorAll('details')].map((d, i) => (d.open ? i : -1)).filter((i) => i >= 0) }
    choose(v)(id)
    setView(v)
    history.pushState(null, '', `${location.pathname}${location.search}${jh}${viewSuffix(v)}`)
    window.scrollTo(0, 0)
  } }
  const running = an.verdict !== 'none'
  return (
    <>
      {strip}
      {!noViews && sw}
      {dateline}
      {verdictCard}
      {/* The next hour first, then the rest of the four hours (John, November 24th 2026). */}
      {running && (
        <div className="grid">
          <FirstPanel a={an} act={act} />
          <LaterPanel a={an} act={act} />
        </div>
      )}
      {/* The days ahead higher up, as it affects plans; then the destination station: changing there, and its exits; then the
          history (John, December 4th 2026). The line closed today: National Rail's advice, which the verdict points to. The
          last train gone for now: the last two hours, the days ahead and the last week, as people then plan for later
          (fresh look 3.1). Message home, the way out from your train and the arrivals are in the other two views. */}
      {ways}
      <div id="days-ahead"><DaysAhead days={days} journey={journeyNames} /></div>
      {running && <Connection a={an} days={days} again={again} title={`Changing at ${an.to}?`} />}
      {!closed && <Exits a={an} only />}
      {!closed && <section className="card sec block"><h3>The last two hours</h3><p>{lastTwoLines(an).join(' ')}</p></section>}
      {!closed && <LastWeek key={jh} from={journey.from} to={journey.to} fromName={an.from} toName={an.to} elizabeth={elizabeth && endOut} noRecord={noRecord} standIn={stand ? { ...stand, left: stand.side === 'to' ? an.to : an.from } : null} others={others} />}
      <QuoteCard />
      {/* Fact of the journey, last, just above "About these figures" (John, November 22nd 2026). Only with a train in the
          next four hours, as its stops say which way the journey goes. */}
      {!closed && running && <FactCard from={an.fromCrs} to={an.toCrs} fromName={an.from} toName={an.to} stops={an.stops.map(([c]) => c)} />}
    </>
  )
}
