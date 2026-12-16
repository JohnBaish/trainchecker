// Option A as built (John, December 16th 2026): a train tapped on the board, "This is my train", then Back to All trains
// at the same place with the board open; My train's order (Tell someone above the way out); no Share without a platform.
// Reading to Paddington at 6.24pm on November 17th 2026, Paddington's arrival board made up with no platforms
// (ILLUSTRATION ONLY). vite preview on 4620.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../api/live.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const s = JSON.parse(readFileSync(new URL('../mockups/snapshots/20261117-1824-RDG-PAD.json', import.meta.url), 'utf8'))
const rdg = trim(s.from, s.to, s.taken, s.boards.map((b) => b.board))
const body = { ...rdg, arrivals: rdg.services.filter((x) => x.sta && x.sta <= '20:24').map((x) => ({ ...x, id: x.id.slice(0, 8) + 'PADTON__', platform: null })) }
const clock = `{ const T = ${Date.parse(rdg.taken)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`
const b = await chromium.launch()
for (const [tag, opts] of [['390-dark', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: 'dark' }], ['1200-light', { viewport: { width: 1200, height: 900 }, colorScheme: 'light' }]]) {
  const ctx = await b.newContext(opts)
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(clock)
  await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }))
  for (const x of ['days', 'connect', 'week']) await p.route(`**/api/${x}**`, (q) => q.fulfill({ status: 503, body: '' }))
  await p.goto('http://localhost:4620/#RDG-PAD')
  const fold = p.locator('.trains-fold').first()
  await fold.locator('summary').click(); await p.waitForTimeout(300)
  const hint = await fold.locator('.ptaphint').first().innerText()
  const row = fold.locator('.brow.tappable').nth(4)
  await row.scrollIntoViewIfNeeded(); await row.click(); await p.waitForTimeout(200)
  const y0 = await p.evaluate(() => scrollY)
  const btns = await row.locator('.bacts button').allInnerTexts()
  await row.locator('button', { hasText: 'This is my train' }).click(); await p.waitForTimeout(600)
  const hash1 = await p.evaluate(() => location.hash)
  const heads = await p.locator('h3').allInnerTexts()
  const shares = await p.locator('.mt-sec .tap-reply button, .mt-sec button', { hasText: /these directions/ }).count()
  const leaving = await p.locator('.mt-sec').first().innerText().catch(() => '')
  await p.goBack(); await p.waitForTimeout(800)
  const hash2 = await p.evaluate(() => location.hash)
  const tab = await p.locator('.mt-switch [aria-selected="true"]').innerText()
  const y1 = await p.evaluate(() => scrollY)
  const open = await fold.evaluate((d) => d.open, null, { timeout: 2000 }).catch(() => 'no fold')
  const side = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  console.log(tag, { hint, btns, hash1, order: heads.filter((h) => /Tell someone|Leaving at|Changing/.test(h)), shares, leaving: leaving.split('\n').slice(0, 3).join(' | '), hash2, tab, y0, y1, open, side, errors })
  await ctx.close()
}
await b.close()
