# Which side the platform is on (December 20th 2026)

John: in My train, when arriving, say which side of the train the platform will be on; Reading and Paddington
only, for now. Shown in "Leaving at …", straight after "Your train is due into platform N.", while the train is
still on its way and once B's arrival board gives the platform. Nowhere else (not All trains, Tracking, Message
home or the Share picture).

Sentence (agreed by John, December 20th 2026): "The platform will be on the train’s left as it comes in." John
checked the table below and confirmed it is right for both stations.

## How it was worked out

From OpenStreetMap (the south-east extract of December 11th 2026 and the Greater London one of December 13th,
download.openstreetmap.fr, checksums checked): `extract.py` keeps the track and platform shapes near each station,
`sides.py` finds the track alongside each platform and which side of it the platform lies, heading along the
station (Reading 98°, Paddington 130°, roughly east), and the buffer stops that make a platform a bay.

- Every platform at both stations is drawn as its own shape, island faces included (8 and 9 are two shapes), so
  each has one track and one side.
- Paddington's tracks carry their platform numbers on the map, and in every case the nearest track was the one
  with the same number: two kinds of evidence agreeing.
- Reading's tracks don't carry numbers, but the pattern is consistent: through platforms alternate side, and
  platform 9's track is the Down Main, 10's the Up Main, 15's the Up Relief.
- National Rail's station maps weren't used: they show the layout but not reliably which track a face belongs to,
  and the map data was clearer.

The train's direction at B comes from its stop before B (or A, if it runs non-stop), compared with the station's
direction (`src/lib/platformSide.ts`). Nothing is said where no train comes in that way (a bay, a terminus).

## The table, for John to check

Left and right as the train is going.

Paddington (every train comes in from the west):
1. Platform 1: right
2. Platform 2: left
3. Platform 3: right
4. Platform 4: left
5. Platform 5: right
6. Platform 6: left
7. Platform 7: right
8. Platform 8: left
9. Platform 9: right
10. Platform 10: left
11. Platform 11: right
12. Platform 12: left
13. Platform 14: right (13 isn't on the map)
14. Elizabeth Line platform A (eastbound, from Reading): right
15. Elizabeth Line platform B (westbound): right

Reading, coming in from the west (Didcot, Oxford, Tilehurst, Theale, Reading West…) / from the east (Paddington,
Twyford, Earley, Wokingham…):
16. Platforms 1 and 3 (bays, from the west only): left
17. Platform 2 (bay, from the west only): right
18. Platforms 4 and 6 (bays, from the east only): left
19. Platform 5 (bay, from the east only): right
20. Platforms 7, 9, 11, 13 and 15: right from the west, left from the east
21. Platforms 8, 10, 12 and 14: left from the west, right from the east

A lettered platform (15A) takes its platform's side.

Pictures: `pad-*.png`, `rdg-*.png` (`shoot.mjs`, `shoot-reading.mjs`; arrival boards made up, ILLUSTRATION ONLY).
Licence: as `src/data/exits-LICENCE.md` (OpenStreetMap, Open Database Licence).
