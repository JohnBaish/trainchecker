// The Share pictures of November 29th 2026 on a saved board (preview on port 4620): at 1200px the three
// fold pictures read back from the clipboard (the first panel's, the later panel's, the trains that aren't
// on time); at 390px with touch, "Share this journey" with the share sheet stubbed, so the picture and
// words it would send are saved. Usage: node design/previews/share-all/shoot.mjs <snapshot> <outPrefix>
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../../api/live.ts'
const { chromium, devices } = createRequire(import.meta.url)('playwright')
const [file, out] = process.argv.slice(2)
const s = JSON.parse(readFileSync(new URL(`../../mockups/snapshots/${file}`, import.meta.url), 'utf8'))
const snap = trim(s.from, s.to, s.taken, s.boards.map((b) => b.board))
const clock = `{ const T = ${Date.parse(s.taken)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`
const b = await chromium.launch()
const errors = []
async function open(ctx) {
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(clock)
  await p.route('**/api/live?**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }))
  await p.route('**/api/days**', (r) => r.fulfill({ status: 503, body: '' }))
  await p.goto(`http://localhost:4620/#${s.from}-${s.to}`)
  await p.waitForSelector('.grid', { timeout: 8000 })
  await p.evaluate(() => document.fonts.ready)
  return p
}
const read = (p) => p.evaluate(async () => {
  const items = await navigator.clipboard.read()
  const blob = await items[0].getType('image/png')
  const buf = new Uint8Array(await blob.arrayBuffer()); let t = ''; for (const x of buf) t += String.fromCharCode(x); return btoa(t)
})
{
  const ctx = await b.newContext({ viewport: { width: 1200, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] })
  const p = await open(ctx)
  const panels = p.locator('.grid > section')
  const folds = [[0, 'first', 'Show the trains and platforms', 'Copy these trains'], [1, 'later', 'Show the trains and platforms', 'Copy these trains'], [1, 'late', 'on time', null]]
  for (const [i, name, sum, label] of folds) {
    const fold = panels.nth(i).locator('details', { has: p.locator('summary', { hasText: sum }) }).first()
    if (!(await fold.count())) { console.log(name, 'no fold'); continue }
    await fold.locator('summary').click()
    const btn = label ? fold.getByRole('button', { name: label }) : fold.getByRole('button', { name: /^Copy (these|this) trains?$/ })
    if (!(await btn.count())) { console.log(name, 'no share'); continue }
    await btn.click()
    await fold.locator('.share-status', { hasText: 'Copied' }).waitFor({ timeout: 10000 })
    writeFileSync(`${out}-${name}.png`, Buffer.from(await read(p), 'base64'))
    await fold.screenshot({ path: `${out}-${name}-fold-1200.png` })
  }
  console.log('fonts', await p.evaluate(() => [document.fonts.check('34px Figtree'), document.fonts.check('44px Caprasimo')]))
  await ctx.close()
}
{
  const ctx = await b.newContext({ ...devices['iPhone 13'], colorScheme: 'dark' })
  await ctx.addInitScript(() => {
    navigator.canShare = () => true
    navigator.share = async (d) => {
      const f = d.files?.[0]
      const buf = f ? new Uint8Array(await f.arrayBuffer()) : null
      let t = ''; if (buf) for (const x of buf) t += String.fromCharCode(x)
      window.__shared = { text: d.text, title: d.title, url: d.url, name: f?.name, png: buf ? btoa(t) : null }
    }
  })
  const p = await open(ctx)
  await p.getByRole('button', { name: 'Share this journey' }).click()
  await p.waitForFunction(() => window.__shared, null, { timeout: 10000 })
  const sh = await p.evaluate(() => window.__shared)
  if (sh.png) writeFileSync(`${out}-top.png`, Buffer.from(sh.png, 'base64'))
  console.log('top share:', JSON.stringify({ title: sh.title, text: sh.text, url: sh.url, name: sh.name }))
  const late = p.locator('details', { has: p.locator('summary', { hasText: 'on time' }) }).first()
  if (await late.count()) {
    await late.locator('summary').click()
    await late.screenshot({ path: `${out}-late-fold-390.png` })
    const btn = late.getByRole('button', { name: /^Share (these|this) trains?$/ })
    console.log('late button height', (await btn.boundingBox())?.height)
  }
  console.log('sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth))
  await ctx.close()
}
console.log(file, 'errors', errors.length, errors.slice(0, 3))
await b.close()
