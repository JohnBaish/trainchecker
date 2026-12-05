// Clearing the station box takes the answer away (John, December 5th 2026); based on footbridge.mjs: Connections answered on the real boards saved at 2.55pm on
// November 21st 2026 (vite preview on 4620), the page's clock set to then.
// Usage: node design/previews/connection/footbridge.mjs <out-dir>
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { places, trimConnect } from '../../../api/connect.ts'
import { trim } from '../../../api/live.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const out = process.argv[2] || '.'
const dir = new URL('../../mockups/snapshots/20261121-1455-connection/', import.meta.url)
const read = (f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8'))
const TAKEN = '2026-11-21T14:55:00Z'
const nta = read('NTA.json')
const rdg = { locationName: 'Reading', trainServices: [0, 15, 30, 45, 60, 75, 90, 105].flatMap((o) => read(`RDG-w${o}.json`).trainServices || []) }
const to = (b, crs, name) => ({ locationName: b.locationName, filterLocationName: name,
  trainServices: (b.trainServices || []).filter((s) => (s.subsequentCallingPoints || []).some((g) => (g.callingPoint || []).some((c) => c.crs === crs))) })
const came = (b, j) => { const ids = new Set((j.trainServices || []).map((s) => s.serviceID.slice(0, 8))); return { trainServices: (b.trainServices || []).filter((s) => ids.has(s.serviceID.slice(0, 8))) } }

const RUNS = [
  { name: 'IVY-NTA-TQY', a: 'IVY', b: 'NTA', file: 'IVY-NTA.json', board: nta, c: 'TQY', cName: 'Torquay', type: 'Torq', std: '15:04' },
  { name: 'TWY-RDG-SWI', a: 'TWY', b: 'RDG', file: 'TWY-RDG.json', board: rdg, c: 'SWI', cName: 'Swindon', type: 'Swin', std: '15:07' },
  { name: 'TWY-RDG-PAD', a: 'TWY', b: 'RDG', file: 'TWY-RDG.json', board: rdg, c: 'PAD', cName: 'London Paddington', type: 'London Padd', std: '15:07', chip: 'Elizabeth Line' },
]
const r = RUNS[0]
const b = await chromium.launch()
for (const opts of [{ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, { viewport: { width: 1200, height: 900 } }]) {
  const journey = read(r.file)
  const snap = trim(r.a, r.b, TAKEN, [journey])
  const ctx = await b.newContext(opts)
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(`{ const T = ${Date.parse(TAKEN)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`)
  await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }))
  await p.route('**/api/days**', (q) => q.fulfill({ status: 503, body: '' }))
  await p.route('**/api/connect?**', (q) => {
    const u = new URL(q.request().url())
    const body = u.searchParams.get('to')
      ? trimConnect(r.b, r.c, TAKEN, [to(r.board, r.c, r.cName)], [came(r.board, journey)], u.searchParams.get('train'))
      : { taken: TAKEN, at: r.b, places: places([r.board]) }
    q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  })
  await p.goto(`http://localhost:4620/#${r.a}-${r.b}`)
  await p.locator('.connect summary').click()
  const box = p.locator('.connect input')
  const ask = async () => {
    await box.fill(r.type); await p.waitForTimeout(500)
    await p.locator('.connect .suggest li', { hasText: r.cName }).first().click()
    await p.getByRole('button', { name: 'Next' }).click()
    await p.locator('.connect .cmine').first().click()
    await p.locator('.connect .canswer').waitFor({ timeout: 8000 })
  }
  const count = async () => [await p.locator('.connect .canswer').count(), await p.locator('.connect .cmine').count()]
  await ask()
  const before = await count()
  await p.locator('.connect .station .clear').click()
  const cleared = await count()
  await ask()
  await box.fill('Paign')
  const typing = await count()
  console.log(opts.viewport.width, 'answer, trains:', before, 'after the cross:', cleared, 'typing another:', typing, 'errors', errors.length)
  await ctx.close()
}
await b.close()
