// The location button and the crosses on Recent (John, December 16th 2026). A pretend location at
// Reading station; four recent journeys put on the device first. Run against `vite preview` on 4620.
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const dir = new URL('.', import.meta.url).pathname
const recent = [['PAD', 'RDG', 'London Paddington to Reading'], ['RDG', 'PAD', 'Reading to London Paddington'], ['MAC', 'SOT', 'Macclesfield to Stoke-on-Trent'], ['SOT', 'MAC', 'Stoke-on-Trent to Macclesfield']]
const b = await chromium.launch()
for (const [name, opts] of [['phone-dark', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: 'dark' }], ['computer-light', { viewport: { width: 1200, height: 900 }, colorScheme: 'light' }]]) {
  const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1, geolocation: { latitude: 51.4588, longitude: -0.9718 }, permissions: ['geolocation'] })
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(String(e)))
  await p.addInitScript((r) => localStorage.setItem('trainchecker.recent', JSON.stringify(r.map(([from, to, label]) => ({ from, to, label })))), recent)
  await p.goto('http://localhost:4620/')
  await p.waitForSelector('.chooser')
  await p.locator('.chooser').screenshot({ path: `${dir}${name}-before.png` })
  await p.click('button.here')
  await p.waitForSelector('.nearby li')
  const rows = await p.locator('.nearby li .nearby-name').allInnerTexts()
  await p.locator('.chooser').screenshot({ path: `${dir}${name}-nearby.png` })
  await p.click('.nearby li:first-child button:has-text("From")')
  const fromVal = await p.inputValue('.from input')
  const stillOpen = await p.locator('.nearby').count()
  await p.click('button[aria-label^="Remove Macclesfield"]')
  const left = await p.locator('.recent-chip a').allInnerTexts()
  const stored = await p.evaluate(() => JSON.parse(localStorage.getItem('trainchecker.recent')).length)
  await p.locator('.chooser').screenshot({ path: `${dir}${name}-after.png` })
  const xs = await p.locator('.recent-x').evaluateAll((e) => e.map((x) => [x.getBoundingClientRect().width, x.getBoundingClientRect().height]))
  const sideways = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  console.log(name, { rows, fromVal, stillOpen, left, stored, xs: xs[0], here: await p.locator('button.here').evaluate((e) => [e.getBoundingClientRect().width, e.getBoundingClientRect().height]), sideways, errors })
  await ctx.close()
}
await b.close()
