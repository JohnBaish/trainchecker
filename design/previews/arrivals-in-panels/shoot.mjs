// Arrival times at B in both panels' boards (option C), late arrivals plain and in bold (?late=bold), on saved boards, both "trains and
// platforms" folds open, at 390px dark with touch and 1200px light (preview on port 4620; mock-up,
// November 29th 2026). Usage: node design/previews/arrivals-in-panels/shoot.mjs <snapshot> <outPrefix>
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../../api/live.ts'
const { chromium, devices } = createRequire(import.meta.url)('playwright')
const [file, out] = process.argv.slice(2)
const s = JSON.parse(readFileSync(new URL(`../../mockups/snapshots/${file}`, import.meta.url), 'utf8'))
const snap = trim(s.from, s.to, s.taken, s.boards.map((b) => b.board))
const clock = `{ const T = ${Date.parse(s.taken)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`
const b = await chromium.launch()
const errors = []
for (const [name, opts] of [['390', { ...devices['iPhone 13'], colorScheme: 'dark' }], ['1200', { viewport: { width: 1200, height: 900 }, colorScheme: 'light' }]]) {
  for (const m of ['plain', 'bold']) {
    const ctx = await b.newContext(opts)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errors.push(e.message))
    await p.addInitScript(clock)
    await p.route('**/api/live?**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }))
    await p.route('**/api/days**', (r) => r.fulfill({ status: 503, body: '' }))
    await p.goto(`http://localhost:4620/${m === 'bold' ? '?late=bold' : ''}#${s.from}-${s.to}`)
    await p.waitForSelector('.grid', { timeout: 8000 })
    await p.evaluate(() => document.fonts.ready)
    const folds = p.locator('.grid details', { has: p.locator('summary', { hasText: 'trains and platforms' }) })
    for (let i = 0; i < await folds.count(); i++) await folds.nth(i).locator('summary').click()
    // The first panel, from its heading to about eight rows of its board.
    const box = await p.locator('.grid > section').first().boundingBox(); box.y += await p.evaluate(() => scrollY)
    await p.screenshot({ path: `${out}-${m}-${name}.png`, fullPage: true, clip: { x: box.x, y: box.y, width: box.width, height: Math.min(box.height, name === '390' ? 900 : 760) } })
    const over = await p.evaluate(() => [...document.querySelectorAll('.brow')].some((r) => r.scrollWidth > r.clientWidth + 1))
    if (over) console.log(file, m, name, 'a row runs past its edge')
    const wide = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    console.log(file, m, name, 'sideways', wide)
    await ctx.close()
  }
}
console.log('errors', errors.length, errors.slice(0, 3))
await b.close()
