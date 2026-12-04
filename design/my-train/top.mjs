// The top of the page on a phone (John, December 4th 2026): the journey's panel, the switch. 390px and 320px, light and dark.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../api/live.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const out = process.argv[2] || '.'
const s = JSON.parse(readFileSync(new URL('../mockups/snapshots/20261117-1824-RDG-PAD.json', import.meta.url), 'utf8'))
const snap = trim(s.from, s.to, s.taken, s.boards.map((b) => b.board))
const b = await chromium.launch()
for (const [w, scheme, view] of [[390, 'dark', ''], [390, 'light', '/meet'], [320, 'light', ''], [1200, 'light', '']]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, hasTouch: w < 700, isMobile: w < 700, deviceScaleFactor: 2, colorScheme: scheme })
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }))
  await p.route('**/api/**', (q) => (q.request().url().includes('/api/live') ? q.fallback() : q.fulfill({ status: 503, body: '' })))
  await p.goto(`http://localhost:4620/?mock=B#RDG-PAD${view}`)
  await p.locator('.mt-switch').waitFor()
  const side = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  const h = await p.evaluate(() => Math.round(document.querySelector('.strip').getBoundingClientRect().height))
  console.log(`${w} ${scheme}${view}: panel ${h}px tall, sideways ${side}, errors ${errors.length}`)
  await p.screenshot({ path: `${out}/top-${w}-${scheme}${view.replace('/', '-')}.png` })
  await ctx.close()
}
await b.close()
