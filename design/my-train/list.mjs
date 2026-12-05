// My train's list: every train on its way and every one leaving in the next three hours, under hour headings (John,
// December 5th 2026). Reading to Paddington at 6.24pm on November 17th 2026. vite preview on 4620.
// Usage: node design/my-train/list.mjs <out-dir>
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../api/live.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const out = process.argv[2] || '.'
const s = JSON.parse(readFileSync(new URL('../mockups/snapshots/20261117-1824-RDG-PAD.json', import.meta.url), 'utf8'))
const rdg = trim(s.from, s.to, s.taken, s.boards.map((b) => b.board))
const clock = `{ const T = ${Date.parse(rdg.taken)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`
const b = await chromium.launch()
for (const [tag, opts] of [['390-dark', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' }], ['1200-light', { viewport: { width: 1200, height: 900 }, colorScheme: 'light' }]]) {
  const p = await (await b.newContext(opts)).newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(clock)
  await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rdg) }))
  for (const x of ['days', 'connect', 'week']) await p.route(`**/api/${x}**`, (q) => q.fulfill({ status: 503, body: '' }))
  await p.goto('http://localhost:4620/#RDG-PAD/mytrain')
  await p.locator('.mt-ask .cmine').first().waitFor(); await p.waitForTimeout(300)
  const heads = await p.locator('.mt-ask .chour').allInnerTexts()
  const n = await p.locator('.mt-ask .cmine').count()
  const times = await p.locator('.mt-ask .cmine b').allInnerTexts()
  const side = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  await p.locator('.mt-ask').screenshot({ path: `${out}/list-${tag}.png` })
  console.log(`${tag}: ${n} trains, ${times[0]} to ${times.at(-1)}; headings ${JSON.stringify(heads)}; sideways ${side}, errors ${errors.length}`)
}
await b.close()
