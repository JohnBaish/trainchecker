# Trainchecker: working notes

"How's this train line doing." A baish.net tool that tells someone, in
plain English and gently, how their train journey from A to B looks: the
next four hours, the platforms, the last week, the days ahead, and another
way round if needed.

**Project tracker:** when something significant changes (a stage
finished, a decision made, something goes live or is parked), update
`trainchecker.md` and its line in `INDEX.md` in
`JohnBaish/baish.net-directory`, following that repo's README, straight
to its `main` (John's standing permission, even when this session was
given its own branch). Before committing there, run
`node site/check-tracker.mjs` in that repo and fix anything it lists.

## Read these first

0. Where things stand: live at trainchecker.baish.net since November 18th 2026, and on the baish.net page. Which
   side the platform is on in My train covers only Reading and Paddington (`design/platform-sides/README.md`).
   Open, for John: the baish.net overview, and a look through the 106 stations applied by Claude's judgement and
   the 90 held back (`design/platform-directions/mid-maps-applied-2026-12-13.md`). The agreed wording: `SPEC.md`
   §8 to §16.
1. `design/handover-2026-11-17.md`: John's brief, in his own words.
2. `SPEC.md`: what the tool does, with John’s answers (§7) and everything agreed since (§8 to §16).
3. `PLAN.md`: the stages.
4. `HOUSE-STYLE.md`: the shared design and ways of working.
5. `SEO-HANDOVER.md`: when search work comes up (stage 5).
6. `design/handover-platform-links-2026-11-21.md`: "over the footbridge" (how platforms connect,
   for Connections), live since November 21st 2026; the trial and build in
   `design/platform-links-trial/`. Since November 24th 2026 the same tables give a rough location guide
   when a platform is tapped (`design/platform-directions/`; John's corrections in
   `design/platform-links-trial/exits-overrides.json` and `links-overrides.json`, and `src/data/to-platform.json`; Reading in full,
   numbered, in `reading.md`).
7. `design/passes-near/README.md`: "Your train passes near…" (an interesting thing near each
   stretch, with the train's side), with John's decisions and the prompt for the page. Since November 22nd
   2026 every stretch in England is in `stretches.json` (2,376), and since November 23rd 2026 all of them
   are done (`design/passes-near/COVERAGE.md`; what remains is upkeep when the network is rebuilt).
   On the page as "Fact of the Journey" since November 22nd 2026: after any change to the items, run
   `design/passes-near/to_site.py` (COVERAGE.md step 8), or the change doesn't reach the page.
   Since December 16th 2026 the page doesn't load the whole file: `scripts/build-facts.mjs` (run by `npm run build` and
   `npm run dev`) splits it into `public/facts/` (not in git), and a journey fetches only the network and the one fact shown.
8. `design/follow-my-train/README.md`: "Follow my progress", a link in Message home's Share to a page
   about the train you're on; live since November 26th 2026, with John's decisions of that day.

## Key points

- Merge anything a visitor could see only when John says so (house style §10).
- Never write a key or token into a file, log or commit. Keys live in
  Vercel's settings as "Secret" variables (house style §9). The Rail
  Data Marketplace's key goes in an `x-apikey` header; its "consumer
  secret" isn't used.
- `vercel.json` sets the functions' region (`lhr1`) and time limits. Automatic deployments
  are on again since stage 3 was merged (November 17th 2026): `main` is the live site at
  trainchecker.baish.net (also trainchecker-alpha.vercel.app), each branch gets a preview: `https://trainchecker-git-<branch>-john-baish.vercel.app/`,
  the branch name with "/" as "-" (e.g. `trainchecker-git-claude-quirky-feynman-l9a8pb-john-baish.vercel.app`,
  John, November 20th 2026). Vercel shortens names over 63 characters, so a long branch name
  won't fit this pattern: then use the commit's Vercel "Details" link on GitHub.
- **The app (stage 3):** Vite, React and TypeScript, parts copied from Riverwatcher
  (`organic.css`, `theme.ts`, `ThemeSwitch.tsx`, `responsive.ts`, `words.ts`) and the
  agreed mock-ups' styles (`src/styles/global.css`). Four Vercel functions: `api/live.ts`
  (the live board, five windows), `api/week.ts` (the history, one half hour), `api/days.ts`
  (stage 4: the incidents feed, live to the end of Sunday; matched in the page by
  `src/lib/incidents.ts`) and `api/connect.ts` (Connections: the stations and trains onward from
  the changing station; its sums and sentences in `src/lib/connection.ts`). The rules in
  `src/lib/analyse.ts`, every sentence in `src/lib/sentences.ts`. `npm run dev` and `vite
  preview` serve the functions too (`vite.config.ts`); from a cloud session run them with
  `NODE_USE_ENV_PROXY=1 RDM_LDB_KEY=proxy-injected RDM_HSP_KEY=proxy-injected RDM_KB_KEY=proxy-injected RDM_ARR_KEY=proxy-injected`
  (only the key saved here works). `npm run check`: `scripts/check-rules.ts`, `scripts/check-api.ts`,
  `scripts/check-days.ts`, `scripts/check-connection.ts` and the rest (`scripts/check-arrivals.ts` for the arrival board), on the real snapshots.
  Browser checks: `design/previews/stage3/sweep.cjs` and `try.cjs` (preview on port 4620).
- Functions run in London (`lhr1`): the incidents licence allows UK use
  only.
- Every figure on the page comes from real data. Examples in documents
  are marked "illustration only".
- Copied from `JohnBaish/clockwheel` (first on November 17th
  2026, re-copied since): `HOUSE-STYLE.md`, `SEO-HANDOVER.md`, `.claude/skills/fresh-look/`
  and `.github/workflows/tidy-branches.yml`. Clockwheel holds the master
  copies.
- Testing from a cloud session: only one Rail Data Marketplace key is saved at a time, as they share an address, so they're
  swapped through the secure form. Saved since December 19th 2026: Live Departure Board. Update this line when it changes.
- After rebuilding `exits.json` or `platform-links.json`, run `design/platform-links-trial/merge_halves.py`, or half
  platforms ("1a", "1b") stop matching the boards; `scripts/check-exits.ts` fails if any are left.

## Log

The dated history of every change, with John's decisions and anything left
alone on purpose, is in `LOG.md`, newest first. It isn't loaded
automatically. Before changing something, search it for that section, file or
station, and read the newest few entries. Add each new entry at the top.
