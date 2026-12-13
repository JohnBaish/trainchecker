# The mid-sized stations' maps (December 2026)

Stations with three to seven platforms on the map whose National Rail station maps had never been read (360;
`stations-360.json`). Maps downloaded from each station's National Rail page (`map-files.json`; the maps themselves
aren't kept, as agreed in November: only the information about public exits is used). Read by eye, following
`maps-brief.md`; results in `maps-read-mid-01.json` to `-10.json` (299 stations, 357 have maps). Still to read:
`batch-11.json` and `batch-12.json` (58 stations).

`compare.py` sets the readings against `src/data/exits.json` and the Office of Rail and Road's table 1410 (estimates
of station usage, April 2025 to March 2026, downloaded from dataportal.orr.gov.uk), busiest first. The list for John:
`design/platform-directions/mid-maps-2026-12-09.md`. Nothing from these readings is on the page yet.

About usage (John, December 9th 2026): one five-hour usage limit read about 176 stations; agreed: 125 stations a
limit, keeping the rest for comparing and discussing.

## Where the work paused (December 9th 2026)

- **Done and live:** Stoke-on-Trent from its map (December 8th), its exits renamed by John (December 9th); the
  automatic "the university exit" names taken off (below).
- **"The university exit" names (John, December 9th 2026):** `name_exits.py` (November 22nd) named an exit after the
  nearest university at 36 stations, many plainly wrong (Farringdon, Blackfriars, Fenchurch Street, Marylebone, Liverpool
  Central). All taken out of `../exits-2026-11-22/exit-names.json`, kept in `university-names-removed.json`; 28 stations
  change on the page (they go back to street names; the other eight were already overridden by map readings). Bristol
  Temple Meads keeps John's own "university exit" and Salford Crescent its street, University Road West. Possibly right,
  for John to say whether to put back: Moulsecoomb, Strawberry Hill, Portsmouth & Southsea, Lincoln, Sunderland,
  Northampton, Wolverhampton, Southend Central, Bolton, Maryland, Ashley Down, Hackney Wick, Jewellery Quarter.
- **Next, in order (each about one usage limit or less; 125 stations a limit agreed):**
  1. Done December 13th 2026: John put back Moulsecoomb, Strawberry Hill, Portsmouth & Southsea and Lincoln; the
     rest stay street names (Bolton's exit by platform 5 has no name).
  2. Group A of `design/platform-directions/mid-maps-2026-12-09.md` (32 stations, an exit the page doesn't know about):
     draft corrections about ten at a time, as Stoke was (a `reading`, `line`, `say` in the three corrections files),
     for John to check, then rebuild and merge.
  3. Groups B (88) and C (49) in the same list.
  4. Done December 13th 2026: `batch-11.json` and `batch-12.json` (58 stations) read into `maps-read-mid-11.json` and
     `-12.json`; compared in `design/platform-directions/mid-maps-2026-12-13.md` (25 the same, Group A 6, Group B 27).
     All 357 maps now read.
- **Rebuilding the tables** (from `design/platform-links-trial`): `build_exits_table.py`, `apply_links_overrides.py`,
  `merge_halves.py` (commands in the trainchecker notes, `CLAUDE.md` log of November 24th to December 9th), then
  `npm run check`, `tsc -b`, lint, build.
