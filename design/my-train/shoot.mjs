// The journey's three views (John, December 4th 2026; design/my-train/README.md), photographed and checked on saved boards,
// the page's clock set to each board's time: Reading to Paddington at 6.24pm on November 17th 2026 (the arrival board made
// up from the departures: ILLUSTRATION ONLY); Kings Cross to Edinburgh at 8.59pm (the last train gone); Derby to Matlock
// on November 18th, buses all day (the line closed; a made-up empty board and the saved incidents feed). Also: the train
// chosen is remembered, and opens its view again after a reload. vite preview on 4620.
// Usage: node design/my-train/shoot.mjs <out-dir>
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createRequire } from 'node:module'
import { trim } from '../../api/live.ts'
import { liveItems } from '../../api/days.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const out = process.argv[2] || '.'
const snap = (f) => { const s = JSON.parse(readFileSync(new URL(`../mockups/snapshots/${f}`, import.meta.url), 'utf8')); return trim(s.from, s.to, s.taken, s.boards.map((b) => b.board)) }
const plat = ['9', '11', '12', '10', '14', '8', '11A', '9', '12', '10', '13', '11', '9', '10', '12', '11']
const rdg = snap('20261117-1824-RDG-PAD.json')
const BOARDS = {
  'RDG-PAD': { body: { ...rdg, arrivals: rdg.services.map((x, i) => ({ ...x, platform: plat[i % plat.length] })) }, at: rdg.taken },
  'KGX-EDB': (() => { const k = snap('20261117-2059-KGX-EDB.json'); return { body: k, at: k.taken } })(),
  'DBY-MAT': { body: { taken: '2026-11-18T12:05:00Z', from: 'DBY', to: 'MAT', fromName: 'Derby', toName: 'Matlock', services: [], route: [], stops: [], arrivals: [] }, at: '2026-11-18T12:05:00Z' },
}
const daysAt = (t) => JSON.stringify(liveItems(gunzipSync(readFileSync(new URL('../mockups/snapshots/20261117-2223-incidents.xml.gz', import.meta.url))).toString('utf8'), new Date(t)))
const clockAt = (t) => `{ const T = ${Date.parse(t)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }
const DESK = { viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 }
const b = await chromium.launch()
let problems = 0
async function page(ctx, j) {
  const p = await ctx.newPage()
  p.errors = []
  p.on('pageerror', (e) => p.errors.push(e.message))
  await p.addInitScript(clockAt(BOARDS[j].at))
  await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(BOARDS[j].body) }))
  await p.route('**/api/days**', (q) => (j === 'DBY-MAT' ? q.fulfill({ status: 200, contentType: 'application/json', body: daysAt(BOARDS[j].at) }) : q.fulfill({ status: 503, body: '' })))
  await p.route('**/api/connect**', (q) => q.fulfill({ status: 503, body: '' }))
  await p.route('**/api/week**', (q) => q.fulfill({ status: 503, body: '' }))
  return p
}
async function done(p, name, full = true) {
  await p.waitForTimeout(400)
  const side = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (side > 0 || p.errors.length) { problems++; console.log(`${name}: sideways ${side}, errors ${p.errors.join(' | ')}`) }
  await p.screenshot({ path: `${out}/${name}.png`, fullPage: full })
}
const pick611 = async (p) => { await p.locator('.cmine', { hasText: /6\.11pm/ }).first().click(); await p.locator('.mt-board').waitFor() }
const first = (p) => p.locator('.verdict, .mt-ask, .mt-board').first().waitFor()
for (const [tag, opts, scheme] of (process.env.QUICK ? [] : [['390-light', PHONE, 'light'], ['390-dark', PHONE, 'dark'], ['1200-light', DESK, 'light'], ['844x390-dark', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, 'dark']])) {
  const ctx = await b.newContext({ ...opts, colorScheme: scheme })
  for (const [j, views] of [['RDG-PAD', ['', '/mytrain', '/tracking']], ['KGX-EDB', ['', '/mytrain', '/tracking']], ['DBY-MAT', ['', '/mytrain', '/tracking']]]) {
    for (const v of views) {
      const p = await page(ctx, j)
      await p.goto(`http://localhost:4620/#${j}${v}`)
      await first(p)
      await done(p, `${j}${v.replace('/', '-') || '-all'}-${tag}`)
      if (j === 'RDG-PAD' && v) { await pick611(p); await done(p, `${j}${v.replace('/', '-')}-chosen-${tag}`) }
      await p.close()
    }
  }
  await ctx.close()
}
// Remembered: choose the 6.11pm in My train, then open the plain journey address again; it should open on My train with the
// train chosen. "Not this train?" forgets it.
{
  const ctx = await b.newContext({ ...PHONE, colorScheme: 'light' })
  const p = await page(ctx, 'RDG-PAD')
  await p.goto('http://localhost:4620/#RDG-PAD/mytrain')
  await first(p); await pick611(p)
  await p.goto('http://localhost:4620/#PAD-RDG'); await p.goto('http://localhost:4620/#RDG-PAD'); await p.reload()
  await p.locator('.mt-board, .verdict').first().waitFor()
  const opened = await p.evaluate(() => [document.querySelector('.mt-switch .on')?.textContent, document.querySelector('.mt-name')?.textContent])
  console.log(`Reopened: ${JSON.stringify(opened)}`)
  await p.locator('.mt-change').click()
  await p.reload(); await first(p)
  console.log(`After "Not this train?" and a reload: ${await p.evaluate(() => document.querySelector('.mt-switch .on')?.textContent)}, ${await p.locator('.mt-board').count()} panel`)
  // "Their advice is here" on the closed line.
  const q = await page(ctx, 'DBY-MAT')
  await q.goto('http://localhost:4620/#DBY-MAT/mytrain'); await first(q)
  await q.locator('a', { hasText: /^here$/ }).click()
  await q.waitForTimeout(500)
  console.log(`"here": now on ${await q.evaluate(() => document.querySelector('.mt-switch .on')?.textContent)}, The days ahead at ${await q.evaluate(() => Math.round(document.getElementById('days-ahead').getBoundingClientRect().top))}px from the top`)
  await ctx.close()
}
await b.close()
console.log(`Views with sideways scroll or errors: ${problems}`)
