// The Exits summary on All trains (John, December 4th 2026): a picture of just that part, at 390px.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../api/live.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const s = JSON.parse(readFileSync(new URL('../mockups/snapshots/20261117-1824-RDG-PAD.json', import.meta.url), 'utf8'))
const snap = trim(s.from, s.to, s.taken, s.boards.map((b) => b.board))
const b = await chromium.launch()
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage()
await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }))
await p.route('**/api/**', (q) => (q.request().url().includes('/api/live') ? q.fallback() : q.fulfill({ status: 503, body: '' })))
await p.goto('http://localhost:4620/?mock=B#RDG-PAD')
const sec = p.locator('section.exits')
await sec.waitFor()
const box = await sec.boundingBox()
await p.screenshot({ path: process.argv[2], fullPage: true, clip: { x: 0, y: box.y - 420, width: 390, height: box.height + 640 } })
await b.close()
