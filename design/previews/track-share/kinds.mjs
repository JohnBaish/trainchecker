// "Elizabeth Line" and "slower" in Tracking's list of trains (John, December 16th 2026). Reading to Paddington at
// 6.24pm on November 17th 2026; the arrival board made up from the departures, with its ids given B's own ending as a
// real arrival board's are (ILLUSTRATION ONLY). vite preview on 4620. Usage: node …/kinds.mjs <out-dir>
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../../api/live.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const out = process.argv[2] || '.'
const s = JSON.parse(readFileSync(new URL('../../mockups/snapshots/20261117-1824-RDG-PAD.json', import.meta.url), 'utf8'))
const rdg = trim(s.from, s.to, s.taken, s.boards.map((b) => b.board))
const body = { ...rdg, arrivals: rdg.services.map((x) => ({ ...x, id: x.id.slice(0, 8) + 'PADTON__', platform: '9' })) }
const clock = `{ const T = ${Date.parse(rdg.taken)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`
const b = await chromium.launch()
for (const [tag, opts] of [['390-dark', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' }], ['1200-light', { viewport: { width: 1200, height: 900 }, colorScheme: 'light' }]]) {
  const ctx = await b.newContext(opts)
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(clock)
  await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }))
  for (const x of ['days', 'connect', 'week']) await p.route(`**/api/${x}**`, (q) => q.fulfill({ status: 503, body: '' }))
  await p.goto('http://localhost:4620/#RDG-PAD/tracking')
  await p.locator('.cmine').first().waitFor()
  const rows = await p.locator('.cmine .muted').allInnerTexts()
  console.log(tag, rows.slice(0, 8))
  await p.locator('.cmine').first().locator('xpath=..').screenshot({ path: `${out}/kinds-${tag}.png` })
  console.log(`sideways ${await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)}, errors ${errors.length}`)
  await ctx.close()
}
await b.close()
