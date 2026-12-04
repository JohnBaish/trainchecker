// The station boxes (John, December 4th 2026): a station recognised shows its code and a tick, the name is tidied on
// leaving the box, other stations starting the same way are offered under it, and a name that isn't a station is said so
// on leaving the box. On the first page, at 390px (light and dark) and 1200px. vite preview on 4620.
// Usage: node design/my-train/stations.mjs <out-dir>
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const out = process.argv[2] || '.'
const b = await chromium.launch()
let problems = 0
const check = (what, ok) => { if (!ok) problems++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`) }
for (const [tag, opts] of [['390-light', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'light' }], ['390-dark', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' }], ['1200-light', { viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1, colorScheme: 'light' }]]) {
  const ctx = await b.newContext(opts)
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('http://localhost:4620/')
  const from = p.locator('.from input'), to = p.locator('.to input')
  const shot = (n) => p.locator('.chooser').screenshot({ path: `${out}/${n}-${tag}.png` })
  await from.click(); await from.pressSequentially('readin')
  await shot('1-typing-readin')
  await from.pressSequentially('g')
  check(`${tag}: "reading" shows RDG and a tick`, (await p.locator('.from .ok').innerText()).trim() === 'RDG')
  check(`${tag}: the others offered under it`, /Reading Green Park/.test(await p.locator('.from .also').innerText()) && /Reading West/.test(await p.locator('.from .also').innerText()))
  await shot('2-typed-reading')
  await to.click(); await p.waitForTimeout(450)
  check(`${tag}: tidied to "Reading" on leaving the box`, (await from.inputValue()) === 'Reading')
  check(`${tag}: the others no longer offered once the box is left`, (await p.locator('.from .also').count()) === 0)
  await to.pressSequentially('london padingtn'); await from.click(); await p.waitForTimeout(450)
  check(`${tag}: a misspelt name is said so on leaving the box`, (await p.locator('.to .err').innerText()) === 'Choose a station from the list.')
  check(`${tag}: and has no tick`, (await p.locator('.to .ok').count()) === 0)
  await shot('3-misspelt')
  await to.fill(''); await to.pressSequentially('Bat')
  check(`${tag}: "Bat" (on the way to Bath Spa) has no tick`, (await p.locator('.to .ok').count()) === 0)
  await to.fill(''); await to.pressSequentially('PAD')
  check(`${tag}: "PAD" shows a tick`, (await p.locator('.to .ok').innerText()).trim() === 'PAD')
  await from.click(); await p.waitForTimeout(450)
  check(`${tag}: "PAD" tidied to London Paddington`, (await to.inputValue()) === 'London Paddington')
  await shot('4-both-recognised')
  await from.fill(''); await from.pressSequentially('reading')
  await p.locator('.from .also-pick', { hasText: 'Reading West' }).click()
  check(`${tag}: "Reading West" chosen from under the box`, (await from.inputValue()) === 'Reading West')
  const side = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  check(`${tag}: no sideways scroll, no errors`, side <= 0 && errors.length === 0)
  await ctx.close()
}
await b.close()
console.log(`Problems: ${problems}`)
