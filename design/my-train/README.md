# The journey's three views: All trains, My train, Tracking someone's train (December 4th 2026)

**Built on branch `claude/trusting-dirac-uofrml` (December 4th 2026), for John to test over a couple of days before
merging.** No switches in the address any more: the views are the page. The notes below are the mock-up rounds that led
here, in order; the last section says what was built.

## The mock-up rounds

John (December 4th 2026): two kinds of visitor, people travelling later today and people on a train now
(and a third, Claude's: people meeting a train). Keep the sections, but look again at what goes where, and
at whether "My train" should look different. John leaned towards B, liked C, ruled out A (one page in two
halves) and D (the page guessing).

Built into the real page, behind switches, on branch `claude/trusting-dirac-uofrml`. Without `?mock=` the
page is exactly as live.

- `?mock=B#RDG-PAD`: two views of the journey, switched just under the journey line: "All trains" and "My
  train". (`#RDG-PAD/mytrain` opens on My train.)
- `?mock=C#RDG-PAD`: the planning page with an "I'm on a train" panel under the verdict, opening My train
  as a page of its own, with a link back.
- `&look=card`: My train in the page's usual cards, instead of the board.

**All trains (both B and C):** the verdict, Share, the next hour and the following three hours, the days
ahead (moved up: it affects plans), Connections as "Changing at Reading?", the last two hours, the last
week, more arrivals, the quote, the Fact of the Journey. Message home and Exits move to My train.

**My train:** "Which train are you on, or planning to take?" once, with Find my train from my location;
then, about that train:
1. The board: a dark panel in both themes, the expected time large, the platform at B large, on time or
   how late, a line of its stops with where it is, the follow page's sentence, Check again.
2. Getting off at B (Exits, for that train).
3. Changing trains? (Connections, the train already known).
4. Tell someone (Message home's share and its follow link).
5. The Fact of the Journey for the stretches still ahead (John: keep its name), then the quote of the day.
"Not this train?" goes back to the list.

All wording here is Claude's draft. Where the train sits on the line is halfway between the last stop
passed and the next (nothing finer is known), so the fact "ahead" can be one just passed.

Pictures: `node design/my-train/shoot.mjs <out-dir>` with `vite preview` on port 4620: Reading to
Paddington at 6.24pm on November 17th 2026, the arrival board made up (ILLUSTRATION ONLY).

## The third view, for someone meeting a train (John, December 4th 2026)

John: yes to a third part of the switch; More arrivals moves out of All trains into it. The label isn't settled
("Meeting" the best so far; "Arrivals" an option): try others with `&meet=…` in the address, e.g.
`?mock=B&meet=Arrivals#RDG-PAD/meet`. One-word labels fit on one line down to a 320px phone; two-word ones
("Meet a train", "Their train") wrap to two lines there (`shoot.mjs` measures them).

**Meeting:** "Which train are you meeting at London Paddington?", the arrivals from A due in the next three hours
(the arrival board, with each train's platform at B), then the same station-display panel, "Where to wait" (the
rough location guide to that platform, from the station's entrances), "Keep an eye on it" (the train's own follow
page) and the quote of the day. Drafts throughout.

**John's changes (December 4th 2026, from his iPhone):** the platform's label in line with "Expected into …" and
its number in line with the time; "Where to wait" kept as the heading, but no longer the way to the platform (a
person meeting a train can't usually get past the ticket gates): the Exits summary for the station, then the
location guide's summary for that platform turned round ("Platform 9 is right by the Praed Street exit"; draft
where the platform isn't right by an exit); and the whole arrivals board (More arrivals) under the "Which train?"
list and under "Keep an eye on it".

**Then (John, December 4th 2026):** Where to wait is only the first sentence of the Exits section's summary ("At London
Paddington, the main exits are off the concourse: Praed Street, by platforms 9 and 10, and Eastbourne Terrace, by
platform 1."); the turned-round platform sentence dropped. The list's buttons read "The 5.47pm arrival · platform 11",
with which train under it. Before a train is chosen the board is "Arrivals board"; after, "More arrivals".

**Then (John, December 4th 2026):** the station's exits summary back on All trains, in full, as an "Exits" card after
"Changing at …?" (both are about the destination station). Only the summary: the way out from your train stays in
My train.

**Then (John, December 4th 2026, on his phone):** on a phone, Swap and Change sit up beside "Trains to check", so the
journey panel is shorter (117px, was about 160px at 390px wide); a third label longer than ten letters takes a second
line of the switch to itself ("All trains" and "My train" on the first). The default third label is now John's
"Tracking someone’s train"; `&meet=` still tries others. Computers unchanged. Pictures: `design/my-train/top.mjs`.

**Then (John):** a grey pill outline round the two parts of the switch not chosen, so it reads as three buttons.

**Then (John):** "Which train to London Paddington are you tracking?", and the panel's kicker "The train you’re
tracking", to match "Tracking someone’s train".

**Wording agreed (John, December 4th 2026):** "Where are you going next from London Paddington?" under "Changing
trains?"; "Send the details, with a link they can use to follow your train."; the tracking list's line ends "will
be about that train."; "This train has a page of its own, which you can keep open or save." The rest of the drafts
listed for him are agreed as they are.

## Built (December 4th 2026)

- **The page** (`JourneyView.tsx`): the switch under the journey, on every journey with trains. The address names the view
  (`#RDG-PAD`, `#RDG-PAD/mytrain`, `#RDG-PAD/tracking`). Mock-up C, the card look, `?mock=` and `&meet=` are gone.
- **All trains:** the verdict and Share, the next hour, the following three hours, the days ahead, "Changing at …?",
  the station's Exits summary, the last two hours, the last week, the quote of the day, the Fact of the Journey.
- **My train** and **Tracking someone's train** (`MyTrain.tsx`): as agreed in the rounds above.
- **The three situations** (wording agreed by John): no direct train at all, no switch, the page as before; the last
  train gone, the trains still on their way (or due in) listed, else "None of tonight's trains from Reading to London
  Paddington is still on its way." / "No trains from Reading are due into London Paddington in the next three hours.",
  then the existing "The last direct train … seems to have gone" line; the line closed today, "Be prepared: National
  Rail says no trains are running between … today. Their advice is here." with "here" opening All trains at The days
  ahead.
- **Remembering the train** (`lib/myTrain.ts`, John): kept on the device, one per journey, until 30 minutes after it gets
  in or four hours after it was chosen, whichever first; opening the journey again opens that view with the train
  chosen; "Not this train?" forgets it.
- **About these figures:** two sentences that named the old sections reworded (Claude's drafts): "The directions between
  platforms when changing trains, and the ways out at stations, come from OpenStreetMap…"; "Find my train from my
  location, in My train and Connections, uses…".
- **Checks:** `scripts/check-views.ts` (30) in `npm run check`. Pictures and browser checks: `node design/my-train/shoot.mjs
  <out-dir>` with `vite preview` on port 4620 (every view of three saved journeys at 390px light and dark, 1200px and
  844×390; remembering a train; "here").

**Not done yet:** the follow page (opened from a link someone sends) is as before, not yet a "Tracking" view; Message
home's and Exits' old full sections are no longer on the page but their code stays (used, with the train given, in My
train).

**Then (John, December 4th 2026):** the sections of My train and Tracking someone's train in cards, as in All trains
(they were plain, under rules); the "Which train?" question too.

**Then (John, December 4th 2026):** choosing a train (by a tap or Find my train), and "Not this train?", go to the top
of the page, as switching views does. Chosen from further down the list, the page used to stay where it was, with the
panel's time and platform off the top of the screen. Measured with `design/my-train/landing.mjs` (`H=620` for a short
phone): now the panel starts 364px down, and its time, platform and "on time" end by 567px, inside a 620px-tall screen.

**The station boxes (John, December 4th 2026):** typing a station's full name gave no sign it had been recognised (the
list just vanished, the same as for a name that isn't a station), the capitals weren't tidied, and Reading West and
Reading Green Park vanished with the list. Now (`Chooser.tsx`, every station box): a recognised station shows its code
and a tick in the box ("RDG ✓"; a three-letter word only in capitals, so "Bat" on the way to Bath Spa isn't taken for
another station); the name is tidied to its proper form on leaving the box or pressing Return; while you're in the box,
other stations starting the same way are offered under it ("Or: Reading Green Park · Reading West"); and leaving a box
with a name that isn't a station says "Choose a station from the list." straight away. Checked with
`design/my-train/stations.mjs` (31 checks at 390px light and dark, and 1200px).
