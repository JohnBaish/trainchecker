// "Share this train" on the tracking panel (John, December 15th 2026). Reading to Paddington at 6.24pm on November
// 17th 2026, the arrival board made up from the departures (ILLUSTRATION ONLY). vite preview on 4620.
// Usage: node design/previews/track-share/shoot.mjs <out-dir>
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { trim } from '../../../api/live.ts'
const { chromium } = createRequire(import.meta.url)('playwright')
const out = process.argv[2] || '.'
const s = JSON.parse(readFileSync(new URL('../../mockups/snapshots/20261117-1824-RDG-PAD.json', import.meta.url), 'utf8'))
const rdg = trim(s.from, s.to, s.taken, s.boards.map((b) => b.board))
const plat = ['9', '11', '12', '10', '14', '8', '11A', '9', '12', '10', '13', '11', '9', '10', '12', '11']
const body = { ...rdg, arrivals: rdg.services.map((x, i) => ({ ...x, platform: plat[i % plat.length] })) }
const clock = `{ const T = ${Date.parse(rdg.taken)}; const D = Date; const off = T - D.now(); globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])) } static now() { return D.now() + off } } }`
const VIEWS = [
  { tag: '390-dark', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' },
  { tag: '1200-light', viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light', permissions: ['clipboard-read', 'clipboard-write'] },
]
const b = await chromium.launch()
for (const { tag, ...opts } of VIEWS) for (const [name, n] of [['first', 0], ['third', 2]]) {
  const ctx = await b.newContext(opts)
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(clock)
  // Catch the share sheet on a phone: keep the file and words.
  await p.addInitScript(() => { navigator.canShare = () => true; navigator.share = async (d) => { window.__shared = { title: d.title, text: d.text, url: d.url, file: d.files?.[0] && await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(d.files[0]) }) } } })
  await p.route('**/api/live?**', (q) => q.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }))
  for (const x of ['days', 'connect', 'week']) await p.route(`**/api/${x}**`, (q) => q.fulfill({ status: 503, body: '' }))
  await p.goto('http://localhost:4620/#RDG-PAD/tracking')
  await p.locator('.cmine').nth(n).click()
  await p.locator('.mt-board').waitFor(); await p.waitForTimeout(300)
  const btn = p.locator('.mt-again button', { hasText: /this train/ })
  const h = (await btn.boundingBox()).height
  await p.locator('.mt-board').screenshot({ path: `${out}/panel-${name}-${tag}.png` })
  await btn.click(); await p.waitForTimeout(800)
  let png
  if (opts.hasTouch) {
    const sh = await p.evaluate(() => window.__shared)
    console.log(`  sent: ${sh.title} | ${sh.text} | ${sh.url}`)
    png = sh.file
  } else {
    png = await p.evaluate(async () => { const [it] = await navigator.clipboard.read(); const bl = await it.getType('image/png'); return await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(bl) }) })
  }
  writeFileSync(`${out}/picture-${name}-${tag}.png`, Buffer.from(png.split(',')[1], 'base64'))
  const fonts = await p.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + f.weight).join(','))
  const side = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  console.log(`${tag} ${name}: button ${h}px, sideways ${side}, errors ${errors.length}, status "${await p.locator('.mt-again .share-status').allInnerTexts()}", fonts ${fonts}`)
  await ctx.close()
}
await b.close()
