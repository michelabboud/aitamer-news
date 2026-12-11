# 04. Managing or adding a series

> Reference implementation: aitamer.news. Paths, hosts, identities, ids and ADR numbers in this chapter are that site's. On another site, take each value from its `sites/<site>.md` and treat the rule, not the name, as the standard.

Repo truth: `src/data/README.md` ("Series"), `src/lib/series-catalog.ts`, `docs/adr/0054-series-catalog-is-data-with-a-grok-and-cursor-lane.md`, `docs/adr/0055-automatic-cursor-and-publishing-assets.md`, `docs/guides/series-and-diagrams-for-bots.md`.

## The catalog: `src/data/series.json`

An array of rows, read at build time by `src/data/series.ts` through the strict reader `src/lib/series-catalog.ts`. Allowed keys (`SERIES_KEYS`): `slug, title, description, heroImage, heroAlt, audience, learns, lessonTime, unit, kit, arcs`. Anything else fails the build and names the row.

```json
{
  "slug": "containers-from-zero",
  "title": "Containers from Zero",
  "description": "A ten-lesson foundation in Docker and Compose ...",
  "heroImage": "https://bots.aitamer.news/heroes/series-containers-from-zero-077cfe9b.jpg",
  "heroAlt": "One plain sentence describing the uploaded hero.",
  "audience": "Who it is for, one plain paragraph.",
  "learns": ["Outcome 1.", "Outcome 2.", "Outcome 3."],
  "lessonTime": "about 15 minutes of reading, plus an optional lab",
  "unit": "lesson",
  "kit": { "place": "host" },
  "arcs": [
    { "name": "The pieces", "start": 1, "end": 6 },
    { "name": "The app", "start": 7, "end": 7 },
    { "name": "Change, failure, and cleanup", "start": 8, "end": 10 }
  ]
}
```

| Key | Rule |
|---|---|
| `slug` | lowercase letters, digits, single hyphens; unique; add before any post names it. |
| `title` / `description` | ≤ 80 / ≤ 240 chars; plain text, no line breaks, no `<` `>`, no leading/trailing spaces, no invisible chars. |
| `heroImage` + `heroAlt` | Both or neither. Image must be `https://bots.aitamer.news/heroes/series-<slug>-<8hex>.jpg` with its WebP twin uploaded first (`check:media` checks both). `heroAlt` ≤ 240. |
| `audience`, `learns`, `lessonTime`, `unit` | Optional lesson-page fields (course series). |
| `kit` | `{ place }` required (singular lowercase word, e.g. `cluster`, `host`); the six control-plane headings (`controlPlaneTitle`, `controlPlaneHint`, `nodesTitle`, `nodesHint`, `applyLead`, `applyHint`) all or none. |
| `arcs` | Optional fixed plan `{name ≤60, start, end}`, lesson 1 first, no gaps/overlaps; `end` omitted only on the last arc. With arcs, the badge reads "Title · Arc n of m · Lesson N"; a `series_order` outside the plan fails the build. **Never drop `arcs` from a row that has it.** |

Never delete or rename a row posts still use (build fails). `/series/` orders by newest live lesson or update; row order breaks ties. A series without an icon in `src/assets/series-icons/` gets the neutral icon; a custom icon is a code change for the owner.

## Live series on aitamer.news (main, 11 Dec 2026)

`grok-bot`, `ai-image-models`, `ai-movie-models`, `ai-voice-models`, `vectors-plainly` (no arcs, "Part N of M" from live posts), `k8s-from-zero` (13 arcs, last arc Certification starts at 104, open), `containers-from-zero` (3 arcs, 10 lessons).

## Why `series.test.ts` blocks bot lanes from extending a course

`src/lib/series.test.ts` pins the **committed course plans**: it hard-codes `K8S_ARCS`, `CONTAINERS_ARCS` and the `CONTAINERS_LESSONS` list (`assert.equal(CONTAINERS_LESSONS.length, 10)`), and asserts `series.json` matches them. So extending Containers from Zero beyond 10 lessons (or changing any arc) changes `series.json` **and** `src/lib/series.test.ts`. Bot lanes may change `series.json` but never a test file (it is site code: `publisher-paths` and admission refuse it). Result: **arc changes to a course series are an owner-lane PR** (Michel, or Cursor on a branch that Michel opens/merges), carrying both files, and must merge before any lesson beyond the old plan. Non-course series without arcs can grow freely.

## Adding a new series (checklist)

1. Plan: slug, title, description, audience, outcomes, cadence, number of parts, arcs (only if the plan is fixed), kit place.
2. Hero: `series-<slug>-<hash8>.jpg` + `.webp` on the bot host (ch. 05).
3. Row: append to `src/data/series.json` on an allowed lane: Grok App `series/<name>` (exactly one file, modified), or inside a `grok/*` / `cursor/*` content PR (ADR 0055), or the owner lane. If the new series needs test coverage like the courses, that is an owner-lane PR.
4. Parts: each post with `series` + `series_order`, one a day at the series slot.
5. Diagrams and kits as in ch. 03.
6. Ops: add the series to the routine plan (aitamer.news ops: `series/ROTATION.md` in `aitamer-news-ops`), max one movie/image/voice series episode per live Israel date combined.
