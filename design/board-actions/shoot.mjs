// MOCK-UP pictures: tapping a train on All trains's boards (John, December 16th 2026), designs A, B and C (`?rowtap=`).
// Reading to Paddington at 6.24pm and Bath Spa to Bristol at 6.24pm on November 17th 2026; Paddington's arrival board made
// up from the departures, covering two hours ahead as a real one does (ILLUSTRATION ONLY). vite preview
// on 4620. Usage: node design/board-actions/shoot.mjs <out-dir>
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../api/live.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const out = process.argv[2] || '.'
const load = (f) => { const s = JSON.parse(readFileSync(new URL(`../mockups/snapshots/${f}`, import.meta.url), 'utf8')); return trim(s.from, s.to, s.taken, s.boards.map((b) => b.board)) }
const rdg = load('20261117-1824-RDG-PAD.json'), bth = load('20261117-1824-BTH-BRI.json')
const rdgBody = { ...rdg, arrivals: rdg.services.filter((x) => x.sta && x.sta <= '20:24').map((x) => ({ ...x, id: x.id.slice(0, 8) + 'PADTON__', platform: '9' })) }
const clock = (t) => `{ const T = ${Date.parse(t)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`
const VIEWS = { phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' }, computer: { viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light' } }
const b = await chromium.launch()
const page = async (view, body, hash, style) => {
  const ctx = await b.newContext(VIEWS[view])
  const p = await ctx.newPage()
  p.errors = []
  p.on('pageerror', (e) => p.errors.push(e.message))
  await p.addInitScript(clock(body.taken))
  await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }))
  for (const x of ['days', 'connect', 'week']) await p.route(`**/api/${x}**`, (q) => q.fulfill({ status: 503, body: '' }))
  await p.goto(`http://localhost:4620/${style ? `?rowtap=${style}` : ''}${hash}`)
  await p.locator('.trains-fold').first().waitFor()
  return [ctx, p]
}
const side = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
for (const view of ['phone', 'computer']) for (const style of ['A', 'B', 'C']) {
  const [ctx, p] = await page(view, rdgBody, '#RDG-PAD', style)
  const fold = p.locator('.trains-fold').first()
  await fold.locator('summary').click(); await p.waitForTimeout(400)
  // A train with a platform (the third row), then (A, B) its guide.
  const row = fold.locator('.brow.tappable').nth(2)
  await row.click(); await p.waitForTimeout(300)
  await row.scrollIntoViewIfNeeded()
  await fold.screenshot({ path: `${out}/${style}-${view}-1-tapped.png` })
  const find = row.locator('button', { hasText: /^Find platform/ })
  if (await find.count()) { await find.click(); await p.waitForTimeout(300); await fold.screenshot({ path: `${out}/${style}-${view}-2-guide.png` }) }
  // A train with no platform yet, in the later panel.
  const later = p.locator('.trains-fold').nth(2)
  await later.locator('summary').click(); await p.waitForTimeout(300)
  await fold.locator('.brow.open').click().catch(() => {}) // close the first
  const np = p.locator('.brow.tappable:visible', { has: p.locator('.tapnoplat') }).first()
  if (await np.count()) { await np.click(); await p.waitForTimeout(300); await np.scrollIntoViewIfNeeded(); await np.screenshot({ path: `${out}/${style}-${view}-3-notyet.png` }) }
  else console.log('  (no train without a platform on this board)')
  console.log(`${style} ${view}: sideways ${await side(p)}, errors ${p.errors.length}`)
  await ctx.close()
}
// What choosing does: My train from the first panel, Track from the later panel (a train not yet on Paddington's arrival board).
for (const [v, panel, n] of [['My train', 0, 2], ['Track this train', 2, 25]]) {
  const [ctx, p] = await page('phone', rdgBody, '#RDG-PAD', 'A')
  const fold = p.locator('.trains-fold').nth(panel)
  await fold.locator('summary').click(); await p.waitForTimeout(300)
  const row = n < 0 ? fold.locator('.brow.tappable').last() : fold.locator('.brow.tappable').nth(n)
  const t = (await row.innerText()).replace(/\s+/g, ' ')
  await row.click(); await p.waitForTimeout(200)
  await row.locator('button', { hasText: v === 'My train' ? 'This is my train' : 'Track this train' }).click()
  await p.waitForTimeout(700)
  const tab = await p.locator('.mt-switch [aria-selected="true"]').innerText()
  const head = await p.locator('.mt-board').first().innerText().catch(() => '(no panel)')
  await p.screenshot({ path: `${out}/chosen-${v === 'My train' ? 'mine' : 'track'}-phone.png` })
  console.log(`${v}: tapped ${t}; now on "${tab}", address ${await p.evaluate(() => location.hash)}; panel: ${head.split('\n').slice(0, 4).join(' | ')}; errors ${p.errors.length}`)
  await ctx.close()
}
// Tiles: Bath Spa to Bristol, all from one platform, on a phone.
for (const style of ['A', 'C']) {
  const [ctx, p] = await page('phone', bth, '#BTH-BRI', style)
  const fold = p.locator('.trains-fold').first()
  await fold.locator('summary').click(); await p.waitForTimeout(300)
  const tiles = fold.locator('.stile')
  if (await tiles.count()) { await tiles.nth(1).click(); await p.waitForTimeout(300) } else await fold.locator('.brow.tappable').nth(1).click()
  await fold.screenshot({ path: `${out}/${style}-tiles-phone.png` })
  console.log(`tiles ${style}: ${await tiles.count()} tiles, sideways ${await side(p)}, errors ${p.errors.length}`)
  await ctx.close()
}
// Without the switch: the boards as before.
{ const [ctx, p] = await page('phone', rdgBody, '#RDG-PAD', null); await p.waitForTimeout(1500); console.log(`no switch: tappable rows ${await p.locator('.brow.tappable').count()}, tap badges ${await p.locator('button.tapbadge').count()}`); await ctx.close() }
await b.close()
