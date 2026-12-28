// The line closed, in the browser (December 28th 2026): the page against `vite preview` on port 4620, with National
// Rail's real answers saved in a folder (days.json, live/RDG-PAD.json …). Usage: node try.cjs <folder>
const { chromium } = require('playwright'), fs = require('fs')
const S = process.argv[2], OUT = __dirname
const VIEWS = ['RDG-PAD', 'TWY-PAD', 'BHM-EUS', 'OXF-PAD', 'RDG-CBG', 'RDG-WAT']
const SIZES = [['390-dark', { width: 390, height: 844 }, true, 'dark'], ['1200-light', { width: 1200, height: 900 }, false, 'light'], ['844-light', { width: 844, height: 390 }, true, 'light']]
;(async () => {
  const b = await chromium.launch()
  const ctxOf = async (viewport, touch, colorScheme, wait = 0) => {
    const c = await b.newContext({ viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: 2, colorScheme })
    await c.route('**/api/**', async (r) => {
      const u = new URL(r.request().url()), k = u.pathname.slice(5)
      const f = k === 'days' ? `${S}/days.json` : `${S}/live/${u.searchParams.get('from')}-${u.searchParams.get('to')}.json`
      if (k === 'days' && wait) await new Promise((x) => setTimeout(x, wait))
      return (k === 'days' || k === 'live') && fs.existsSync(f) ? r.fulfill({ path: f, contentType: 'application/json' }) : r.fulfill({ status: 502, body: '{"error":"unavailable"}' })
    })
    return c
  }
  await Promise.all(SIZES.map(async ([n, vp, touch, theme]) => {
    const c = await ctxOf(vp, touch, theme)
    for (const v of VIEWS) {
      const p = await c.newPage(), errs = []
      p.on('pageerror', (e) => errs.push(e.message))
      await p.goto(`http://localhost:4620/#${v}`)
      await p.waitForSelector('.verdict:not([role=status])'); await p.waitForTimeout(600)
      const r = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth > innerWidth, small: [...document.querySelectorAll('.ways .btn')].filter((e) => e.getBoundingClientRect().height < 44).length, verdict: document.querySelector('.verdict').innerText, ways: document.querySelector('.ways')?.innerText ?? null, chooser: !!document.querySelector('.chooser') }))
      console.log(n, v, errs.length ? errs : 'no errors', JSON.stringify(n === '390-dark' ? r : { wide: r.wide, small: r.small }))
      if (n !== '844-light' && ['RDG-PAD', 'TWY-PAD'].includes(v)) await p.screenshot({ path: `${OUT}/${v}-${n}.png`, fullPage: true })
      await p.close()
    }
  }))
  // The engineering work slow to come: never "We can't find" first; then the way round opens its trains.
  const c = await ctxOf(SIZES[0][1], true, 'dark', 1500), p = await c.newPage()
  await p.goto('http://localhost:4620/#RDG-PAD'); await p.waitForTimeout(700)
  console.log('waiting:', await p.locator('.verdict').first().innerText())
  await p.locator('.ways .btn').last().click(); await p.waitForTimeout(2500)
  console.log('link:', p.url(), '|', (await p.locator('.strip h2').innerText()), '|', await p.locator('.verdict').innerText())
  await b.close()
})()
