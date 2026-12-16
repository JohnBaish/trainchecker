// The Fact of the Journey, split for the page (fresh look 4.3, December 16th 2026): opening a journey used to download
// every fact in England (2,349, about 250KB compressed) to show one. Now the page fetches the network of stretches,
// marked with which have a fact (public/facts/network.json, about 20KB compressed), works out the journey's stretches,
// picks one at random and fetches only that fact (public/facts/<stretch>.json, a few hundred bytes).
// Made from src/data/passes-near.json (still the source, and what the checks read) before every build and `npm run
// dev`; public/facts/ isn't kept in git.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const src = new URL('../src/data/passes-near.json', import.meta.url)
const out = new URL('../public/facts/', import.meta.url)
const d = JSON.parse(readFileSync(src, 'utf8'))
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const id = (a, b) => [a, b].sort().join('-')
// [a, b, metres, 1 when the stretch has a fact]
const net = d.stretches.map(([a, b, m]) => (d.items[id(a, b)] ? [a, b, m, 1] : [a, b, m]))
writeFileSync(new URL('network.json', out), JSON.stringify({ s: net }))
for (const [k, v] of Object.entries(d.items)) writeFileSync(new URL(`${k}.json`, out), JSON.stringify(v))
console.log(`build-facts: ${net.length} stretches, ${Object.keys(d.items).length} facts`)
