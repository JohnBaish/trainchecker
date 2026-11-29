// Connections' train list on a busy line (November 29th 2026): Reading to London Paddington's board of
// 6.24pm on November 17th, the onward answer left empty (illustration only). vite preview on 4620.
// Usage: node design/previews/connection-ahead/list.mjs <out-dir>
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../../api/live.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const out = process.argv[2] || '.'
const s = JSON.parse(readFileSync(new URL('../../mockups/snapshots/20261117-1824-RDG-PAD.json', import.meta.url), 'utf8'))
const snap = trim(s.from, s.to, s.taken, s.boards.map((b) => b.board))
const b = await chromium.launch()
for (const v of [{ tag: '1200-light', viewport: { width: 1200, height: 900 }, colorScheme: 'light' }, { tag: '390-dark', viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true }]) {
  const { tag, ...opts } = v
  const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 })
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(`{ const T = ${Date.parse(s.taken)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`)
  await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }))
  await p.route('**/api/days**', (q) => q.fulfill({ status: 503, body: '' }))
  await p.route('**/api/connect?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ taken: s.taken, at: 'PAD', atName: 'London Paddington', to: 'OXF', toName: 'Oxford', arrPlatform: null, trains: [], places: ['OXF'] }) }))
  await p.goto(`http://localhost:4620/#RDG-PAD`)
  await p.locator('.connect summary').click()
  const box = p.locator('.connect input')
  await box.fill('Oxfo'); await p.waitForTimeout(600)
  await p.locator('.connect .suggest li', { hasText: 'Oxford' }).first().click()
  await p.getByRole('button', { name: 'Next' }).click()
  await p.locator('.connect .cmine').first().waitFor()
  const heads = await p.locator('.connect .chour').allInnerTexts(), n = await p.locator('.connect .cmine').count()
  const side = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  const h = await p.locator('.connect').evaluate((e) => e.getBoundingClientRect().height)
  await p.locator('.connect').screenshot({ path: `${out}/list-RDG-PAD-${tag}.png` })
  console.log(tag, 'headings', heads, 'trains', n, 'card height', Math.round(h), 'sideways', side, 'errors', errors.length)
  await ctx.close()
}
await b.close()
