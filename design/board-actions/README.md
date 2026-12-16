# Tapping a train on All trains's boards (mock-up, December 16th 2026)

John (iPhone, Paddington to Reading): tapping a platform or "not yet" on the boards could offer "Choose as my train",
"Track this train" or "Platform directions" (if there's a platform), on all the boards in All trains.

Behind `?rowtap=A`, `?rowtap=B` or `?rowtap=C` (before the "#": `/?rowtap=A#RDG-PAD`); without it the boards are as live.
Pictures from `shoot.mjs` (saved boards, Paddington's arrival board made up: ILLUSTRATION ONLY).

## The three designs

- **A, a row of buttons under the train.** "This is my train", "Track this train", "Find platform 13"; the guide opens
  under them. Two lines on a phone.
- **B, a small menu** under the platform, the three as a list; choosing "Find platform 13" swaps the menu for the guide.
- **C, the guide straight away** (as now), then "This is my train" and "Track this train" under it (and under "Share
  these directions"). One tap fewer for the guide, but the most to take in.

In all three, the whole row is the thing to tap (the time, the train, the platform or "not yet"): bigger than the badge,
and it works for "not yet" and for the boards where every train has one platform (where rows have no badge of their own).

## What it changes

1. The hint: "Tap a train to select it or find its platform.", or "Tap a train to select it." with no guide (both shortened by John for phones, December 16th 2026; were "Tap a train to make it your train, track it, or find its platform." and "…make it your train, or track it.").
2. Choosing goes straight to My train or Tracking with that train, at the top of the page.
3. A train chosen stays in My train's list even when it leaves more than three hours ahead (the later panel reaches four).
4. Tracking a train not yet on the destination's arrival board (it looks about two hours ahead): it comes from the
   departures, with the arrival platform "not yet", never the departure platform (the December 15th bug).
5. Back still leaves the site from a view (`go()` replaces the address); a choice from the boards could add a step so
   Back returns to All trains.
6. One train kept per journey on the device, as now: choosing to track replaces a train chosen as yours on reopening.

## John's decisions (December 16th 2026), built and live

- **Option A**, the wording as drafted (hint, "This is my train", "Track this train", "Find platform 13").
- **Back returns to All trains**, to the same place with the same boards open (a step added with `pushState`; `JourneyView`
  listens for `popstate`). Switching views with the tabs still replaces the address, as before.
- The `?rowtap=` switch and designs B and C were taken out; their pictures stay here as a record (`shoot.mjs` no longer
  runs against the page). `final.mjs` checks the built version.
