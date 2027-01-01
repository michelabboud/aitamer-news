# Recommended reads: what comes after the first version

Status: draft for Michel's decision. Nothing here is built, and no `PLAN.md` row marks this approved. Written 2027-01-01 against `main` at a45c4c3. It continues [the original plan](recommended-reads-plan.md) and changes none of its rules.

## Why

The original plan has phases 0 to 2c. A first version merged on 2026-12-01 (PR #582): the build scores every post and the post page shows up to four cards. The later phases, and parts of phase 1a, are not in the code. This page says what is left and in which order to do it.

## What is built, and what is not

| Part of the original plan | State on `main` |
|---|---|
| End-of-post block, lists computed in each build | Built: `scripts/generate-related.mjs`, `RecommendedReads.astro` |
| Scoring by habitat, subsection and tags | Built, still named `rr-prototype-a` |
| Pin, add, remove and block by hand | Built inside `related.json`, with no entries. The plan's separate overrides file was not made |
| Same-story grouping, title and text similarity, evergreen and shutdown rules | Not built |
| `npm run related -- explain` and `check:related` | Not built |
| Counting views and clicks (phase 1b) | Not built. The block already carries the `data-rr-*` attributes it needs |
| Mid-article card (phase 1c) | Not built. It waits for house promo cards |
| Fresher lists from the data host and tuned weights (phase 2) | Not built, and none of its triggers has been measured |

## Proposed order

**Step 1: finish the scorer.** Add the missing signals, the `explain` command and `check:related`. Move hand edits to their own file, so that generated data and human choices are never in one file. Michel reviews 50 lists across habitats before the model loses the name "prototype".

**Step 2: count, without tracking.** A first-party counter for views and clicks, as the original plan describes in section 6.2: no cookie, no reader id, no stored address, and nothing sent when the browser asks not to be tracked. The privacy page changes in the same release.

**Step 3: decide on phase 2 with numbers.** Move to fresher lists from the data host only when one of the triggers in section 7.5 of the original plan is met. Until then the static lists are enough, because every deploy already recomputes them.

**Out of scope:** the mid-article card, text embeddings, and any per-reader recommendation.

## Done when

- `explain` shows why each of a post's picks was chosen.
- `check:related` fails on a pick that is a draft, scheduled, withdrawn, blocked or missing.
- The counter's totals match a scripted visit, and a visit with Global Privacy Control sends nothing.
- A scorer change re-renders post pages once, and later deploys re-render only what changed.

## Decisions for Michel

1. **Counting:** yes as described, or no measurement at all? Without it, step 3 stays closed.
2. **One counter or two:** house promo cards need the same kind of counter. Recommended: one small Worker for both.
3. **Who edits the hand picks:** people only (recommended), or the desk editor too?
4. **Discovery:** keep the last card for a story from another habitat, as the original plan recommends?
