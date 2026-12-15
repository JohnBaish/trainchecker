// The leaving platform in Tracking comes from A's departure board, not B's arrival board (John, December 15th 2026).
// Reading to Paddington at 6.24pm on November 17th 2026, the arrival board made up with different platforms
// (ILLUSTRATION ONLY). vite preview on 4620. Usage: node design/previews/track-share/dep-platform.mjs <out-dir>
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../../api/live.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const out = process.argv[2] || '.'
const s = JSON.parse(readFileSync(new URL('../../mockups/snapshots/20261117-1824-RDG-PAD.json', import.meta.url), 'utf8'))
const rdg = trim(s.from, s.to, s.taken, s.boards.map((b) => b.board))
const body = { ...rdg, arrivals: rdg.services.map((x) => ({ ...x, platform: 'B9' })) }
const clock = `{ const T = ${Date.parse(rdg.taken)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`
const b = await chromium.launch()
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' })).newPage()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
await p.addInitScript(clock)
await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }))
for (const x of ['days', 'connect', 'week']) await p.route(`**/api/${x}**`, (q) => q.fulfill({ status: 503, body: '' }))
await p.goto('http://localhost:4620/#RDG-PAD/tracking')
// A train not yet left: the 6.3x from Reading.
await p.locator('.cmine', { hasText: /the 6\.3\dpm from Reading/ }).first().click()
await p.locator('.mt-dep').waitFor()
const name = await p.locator('.mt-name').innerText()
const std = name.match(/The ([\d.]+[ap]m)/)[1]
const want = rdg.services.find((x) => { const [h, m] = x.std.split(':').map(Number); return `${h > 12 ? h - 12 : h}.${String(m).padStart(2, '0')}pm` === std })?.platform
const dep = await p.locator('.mt-dep .mt-platnum').innerText()
const arr = await p.locator('.mt-main:not(.mt-dep) .mt-platnum').innerText()
await p.locator('.mt-board').screenshot({ path: `${out}/dep-platform-390-dark.png` })
console.log(`${name}: leaving platform ${dep} (departure board ${want}), arrival platform ${arr}, errors ${errors.length}`)
await b.close()
