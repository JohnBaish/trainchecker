// Which side of the train the platform is on as it comes in (John, December 20th 2026: Reading and Paddington
// only, for now). The table (src/data/platform-sides.json) is from OpenStreetMap, made with
// design/platform-sides/ (see its README); it's under the Open Database Licence, as the exits table is.
// For each platform: the side when the train is heading along the station's axis (a compass bearing), then when
// heading the other way; null where no train comes in that way (a bay, or a terminus).
export type Side = 'left' | 'right'
export type SidesTable = Record<string, { axis: number; p: Record<string, [Side | null, Side | null]> }>
export type Positions = Record<string, [number, number]>

/** The side, from the stop before (where the train comes from), or null when the table can't say. */
export function platformSide(t: SidesTable, at: string, platform: string, before: string, pos: Positions): Side | null {
  const st = t[at]
  const b = pos[before], here = pos[at]
  if (!st || !b || !here || before === at) return null
  // 9B as 9 where 9B isn't in the table.
  const sides = st.p[platform] ?? st.p[platform.replace(/[A-Za-z]+$/, '')]
  if (!sides) return null
  // The train's heading as it comes in: from the stop before towards here, in metres east and north.
  const east = (here[1] - b[1]) * Math.cos((here[0] * Math.PI) / 180), north = here[0] - b[0]
  const r = (st.axis * Math.PI) / 180
  const along = east * Math.sin(r) + north * Math.cos(r)
  return along === 0 ? null : sides[along > 0 ? 0 : 1]
}

/** The sentence (Claude's draft, for John, December 20th 2026), and the way-out answer with it after its first
 *  sentence ("Your train is due into platform 12."), so it's read before the walk out. */
export const sideLine = (side: Side) =>
  `The platform will be on the train’s ${side} as it comes in (on your ${side === 'left' ? 'right' : 'left'} if you’re facing backwards).`
export function withSide(answer: string, side: Side | null): string {
  if (!side) return answer
  const m = /^Your train is due into platform [^.]*\.(?= |$)/.exec(answer)
  return m ? `${m[0]} ${sideLine(side)}${answer.slice(m[0].length)}` : `${answer} ${sideLine(side)}`
}
