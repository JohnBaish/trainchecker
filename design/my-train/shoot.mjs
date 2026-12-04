// "My train" mock-ups (December 4th 2026, for John): B (two views, switched under the journey) and C (an "I'm on a
// train" page of its own), on the saved board, Reading to Paddington at 6.24pm on November 17th 2026, the page's clock
// set to then. The arrival board (the platforms at Paddington) is made up from the departures: ILLUSTRATION ONLY.
// vite preview on 4620. Usage: node design/my-train/shoot.mjs <out-dir>
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../api/live.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const out = process.argv[2] || '.'
const s = JSON.parse(readFileSync(new URL('../mockups/snapshots/20261117-1824-RDG-PAD.json', import.meta.url), 'utf8'))
const plat = ['9', '11', '12', '10', '14', '8', '11A', '9', '12', '10', '13', '11', '9', '10', '12', '11']
const snap = trim(s.from, s.to, s.taken, s.boards.map((b) => b.board))
const body = JSON.stringify({ ...snap, arrivals: snap.services.map((x, i) => ({ ...x, platform: plat[i % plat.length] })) })
const clockAt = `{ const T = ${Date.parse(s.taken)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }
const DESK = { viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 }
const b = await chromium.launch()
let problems = 0
async function shot(name, opts, scheme, url, steps = async () => {}, full = true) {
  const ctx = await b.newContext({ ...opts, colorScheme: scheme })
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(clockAt)
  await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body }))
  await p.route('**/api/days**', (q) => q.fulfill({ status: 503, body: '' }))
  await p.route('**/api/connect**', (q) => q.fulfill({ status: 503, body: '' }))
  await p.route('**/api/week**', (q) => q.fulfill({ status: 503, body: '' }))
  await p.goto(`http://localhost:4620/${url}`)
  await p.locator('.verdict, .mt-board, .mt-ask, .mt-switch').first().waitFor()
  await steps(p)
  await p.waitForTimeout(400)
  const side = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (side > 0 || errors.length) { problems++; console.log(`${name}: sideways ${side}, errors ${errors.join(' | ')}`) }
  await p.screenshot({ path: `${out}/${name}.png`, fullPage: full })
  await ctx.close()
}
const pick = async (p) => { await p.locator('.cmine', { has: p.locator('b', { hasText: /^6\.11pm$/ }) }).first().click() }
for (const [tag, opts, scheme] of [['390-light', PHONE, 'light'], ['390-dark', PHONE, 'dark'], ['1200-light', DESK, 'light']]) {
  await shot(`B-1-trains-${tag}`, opts, scheme, '?mock=B#RDG-PAD')
  await shot(`B-2-my-train-ask-${tag}`, opts, scheme, '?mock=B#RDG-PAD/mytrain', async () => {}, false)
  await shot(`B-3-my-train-${tag}`, opts, scheme, '?mock=B#RDG-PAD/mytrain', pick)
  await shot(`B-4-my-train-card-look-${tag}`, opts, scheme, '?mock=B&look=card#RDG-PAD/mytrain', pick)
  await shot(`C-1-trains-${tag}`, opts, scheme, '?mock=C#RDG-PAD', async () => {}, false)
  await shot(`C-2-my-train-${tag}`, opts, scheme, '?mock=C#RDG-PAD', async (p) => { await p.locator('.mt-onboard').click(); await p.locator('.mt-ask').waitFor(); await pick(p) })
}
// Meeting a train (John, December 4th 2026): the list, then the 6.11pm chosen.
for (const [tag, opts, scheme] of [['390-light', PHONE, 'light'], ['390-dark', PHONE, 'dark'], ['1200-light', DESK, 'light']]) {
  await shot(`B-5-meeting-ask-${tag}`, opts, scheme, '?mock=B#RDG-PAD/meet', async () => {}, false)
  await shot(`B-6-meeting-${tag}`, opts, scheme, '?mock=B#RDG-PAD/meet', async (p) => { await p.locator('.cmine', { has: p.locator('.muted', { hasText: /the 6\.11pm/ }) }).first().click() })
}
// The switch with other words for the third part, at 390px and 320px: does each fit on one line?
for (const w of [390, 320]) {
  for (const label of ['Meeting', 'Meet a train', 'Their train', 'Arrivals', 'Arriving', 'Waiting']) {
    const ctx = await b.newContext({ ...PHONE, viewport: { width: w, height: 700 }, colorScheme: 'light' })
    const p = await ctx.newPage()
    await p.addInitScript(clockAt)
    await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body }))
    await p.route('**/api/**', (q) => q.request().url().includes('/api/live') ? q.fallback() : q.fulfill({ status: 503, body: '' }))
    await p.goto(`http://localhost:4620/?mock=B&meet=${encodeURIComponent(label)}#RDG-PAD/meet`)
    await p.locator('.mt-switch').waitFor()
    const lines = await p.evaluate(() => [...document.querySelectorAll('.mt-switch button')].map((x) => Math.round(x.getBoundingClientRect().height)))
    const over = await p.evaluate(() => [...document.querySelectorAll('.mt-switch button')].map((x) => x.scrollWidth > x.clientWidth ? 'yes' : 'no'))
    console.log(`${w}px "${label}": heights ${lines.join(', ')}; text wider than its button: ${over.join(', ')}`)
    await p.locator('.mt-switch').screenshot({ path: `${out}/switch-${w}-${label.replace(/ /g, '-')}.png` })
    await ctx.close()
  }
}
// The first screen only, on a phone: what you see before scrolling.
await shot('B-3-my-train-first-screen-390-dark', PHONE, 'dark', '?mock=B#RDG-PAD/mytrain', pick, false)
await shot('B-3-my-train-first-screen-390-light', PHONE, 'light', '?mock=B#RDG-PAD/mytrain', pick, false)
await b.close()
console.log(`Views with sideways scroll or errors: ${problems}`)
