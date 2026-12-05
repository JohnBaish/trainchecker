// The panel before the train leaves (with "Expected to leave …" above the arrival) and once it's on its way (without),
// and the big times without "am"/"pm" (John, December 5th 2026). Reading to Paddington at 6.24pm on November 17th 2026,
// the arrival board made up from the departures (ILLUSTRATION ONLY). vite preview on 4620.
// Usage: node design/my-train/leave.mjs <out-dir>
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../api/live.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const out = process.argv[2] || '.'
const s = JSON.parse(readFileSync(new URL('../mockups/snapshots/20261117-1824-RDG-PAD.json', import.meta.url), 'utf8'))
const rdg = trim(s.from, s.to, s.taken, s.boards.map((b) => b.board))
const plat = ['9', '11', '12', '10', '14', '8', '11A', '9', '12', '10', '13', '11', '9', '10', '12', '11']
const body = { ...rdg, arrivals: rdg.services.map((x, i) => ({ ...x, platform: plat[i % plat.length] })) }
const clock = `{ const T = ${Date.parse(rdg.taken)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`
const VIEWS = [
  { tag: '390-dark', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' },
  { tag: '1200-light', viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light' },
]
const b = await chromium.launch()
for (const { tag, ...opts } of VIEWS) for (const [name, rx] of [['waiting', /^\s*6\.3\dpm/], ['onway', /^\s*6\.11pm/]]) {
  const p = await (await b.newContext(opts)).newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(clock)
  await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }))
  for (const x of ['days', 'connect', 'week']) await p.route(`**/api/${x}**`, (q) => q.fulfill({ status: 503, body: '' }))
  await p.goto('http://localhost:4620/#RDG-PAD/mytrain')
  await p.locator('.cmine', { hasText: rx }).first().click()
  await p.locator('.mt-board').waitFor(); await p.waitForTimeout(300)
  const text = (await p.locator('.mt-board .mt-main').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ')).join(' | ')
  const side = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  await p.locator('.mt-board').screenshot({ path: `${out}/leave-${name}-${tag}.png` })
  console.log(`${tag} ${name}: ${text}  (sideways ${side}, errors ${errors.length})`)
}
await b.close()
