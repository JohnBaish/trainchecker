// Prints, for every saved board, the first panel's heading and opening (the top Share's words) and the
// later panel's trains that aren't on time (for the Share drafts, November 29th 2026).
import { readFileSync, readdirSync } from 'node:fs'
import { trim, type RawBoard } from '../api/live.ts'
import { analyse } from '../src/lib/analyse.ts'
import { firstPanel, laterPanel } from '../src/lib/windows.ts'
const dir = new URL('../design/mockups/snapshots/', import.meta.url)
for (const f of readdirSync(dir).filter((f) => /^\d{8}-\d{4}-[A-Z]{3}-[A-Z]{3}\.json$/.test(f)).sort()) {
  const s = JSON.parse(readFileSync(new URL(f, dir), 'utf8'))
  const a = analyse(trim(s.from, s.to, s.taken, s.boards.map((b: { board: RawBoard }) => b.board)))
  if (a.verdict === 'none') { console.log(f, '(no trains)'); continue }
  const fp = firstPanel(a), lp = laterPanel(a)
  console.log(`${f}\n  ${fp.heading}: ${fp.lines.join(' ')}\n  later rows: ${lp.next?.rows.length ?? 0} ${lp.next?.fold ?? ''}`)
  for (const r of lp.next?.rows ?? []) console.log(`    ${r.time} to ${r.dest} · ${r.what}${r.why}`)
}
