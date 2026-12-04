// Where the page lands when a train is chosen, or "Not this train?" is tapped (John, December 4th 2026): on a phone,
// choosing the first train in the list and one further down, in My train and Tracking someone's train. Saved board,
// Reading to Paddington at 6.24pm on November 17th 2026 (arrivals made up: ILLUSTRATION ONLY). vite preview on 4620.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../api/live.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const s = JSON.parse(readFileSync(new URL('../mockups/snapshots/20261117-1824-RDG-PAD.json', import.meta.url), 'utf8'))
const plat = ['9', '11', '12', '10', '14', '8', '11A', '9', '12', '10', '13', '11', '9', '10', '12', '11']
const snap = trim(s.from, s.to, s.taken, s.boards.map((b) => b.board))
const body = JSON.stringify({ ...snap, arrivals: snap.services.map((x, i) => ({ ...x, platform: plat[i % plat.length] })) })
const clockAt = `{ const T = ${Date.parse(s.taken)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`
const out = process.argv[2]
const b = await chromium.launch()
const where = (p) => p.evaluate(() => {
  const r = (q) => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().top) : null }
  const t = document.querySelector('.mt-platnum, .mt-time'); return { scrollY: Math.round(scrollY), board: r('.mt-board'), ask: r('.mt-ask'), switch: r('.mt-switch'), timeAndPlatformEnd: t ? Math.round(document.querySelector('.mt-status, .mt-time').getBoundingClientRect().bottom) : null, screen: innerHeight }
})
for (const [view, nth] of [['mytrain', 0], ['mytrain', 6], ['tracking', 0], ['tracking', 7]]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: Number(process.env.H || 844) }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })
  const p = await ctx.newPage()
  await p.addInitScript(clockAt)
  await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body }))
  await p.route('**/api/**', (q) => (q.request().url().includes('/api/live') ? q.fallback() : q.fulfill({ status: 503, body: '' })))
  await p.goto(`http://localhost:4620/#RDG-PAD/${view}`)
  await p.locator('.mt-ask').waitFor()
  const btn = p.locator('.mt-ask .cmine').nth(nth)
  await btn.scrollIntoViewIfNeeded()
  const before = await where(p)
  await btn.click(); await p.locator('.mt-board').waitFor(); await p.waitForTimeout(300)
  const after = await where(p)
  if (out) await p.screenshot({ path: `${out}/land-${view}-${nth}.png` })
  await p.locator('.mt-change').click(); await p.locator('.mt-ask').waitFor(); await p.waitForTimeout(300)
  const back = await where(p)
  console.log(`${view}, train ${nth + 1} in the list: before ${JSON.stringify(before)}\n   chosen ${JSON.stringify(after)}\n   "Not this train?" ${JSON.stringify(back)}`)
  await ctx.close()
}
await b.close()
