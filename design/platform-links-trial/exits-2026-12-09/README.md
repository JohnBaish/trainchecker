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
