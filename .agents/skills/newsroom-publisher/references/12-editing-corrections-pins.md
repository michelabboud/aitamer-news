# 12. Editing live posts, corrections, updates, withdrawal, pins

> Reference implementation: aitamer.news. Paths, hosts, identities, ids and ADR numbers in this chapter are that site's. On another site, take each value from its `sites/<site>.md` and treat the rule, not the name, as the standard.

Repo truth: `docs/guides/editing-posts.md`, `scripts/post-edit.mjs`, `src/data/README.md` ("Pins"), `scripts/pins.mjs`, ADR 0050, 0053, plan `docs/plans/2026-10-31-top-nav-and-pinning.md`.

## Edit only your own posts

A bot edits the bot's posts (`desk-bot`, `caret`); Mai, Quill, Foxy, Ari, Michel own theirs. Same lane as a new post, from fresh main; admission keeps the specimen.

| What happened | Action | Reader sees |
|---|---|---|
| Typo, clumsy sentence, dead link swapped for the same page | `edit` | Fixed text, no notice |
| The post said something wrong | `correct` | Dated correction, kept forever |
| News moved on | `update` | `## Update, <date>: <heading>` at the end + Updated date |
| Should not stand (retracted, hoax, legal) | `withdraw` | Page stays with notice; leaves lists, feeds, sitemap, search; specimen retired |
| Withdrawn story was right | `restore` | Back under its own specimen, with a dated correction |

Not-yet-live posts take only `edit` and `withdraw`.

```bash
npm run post-edit -- edit     --slug <slug>
npm run post-edit -- correct  --slug <slug> --text "We said X; the source says Y."
npm run post-edit -- update   --slug <slug> --heading "Vendor ships the fix" --text-file update.md
npm run post-edit -- withdraw --slug <slug> --reason "The vendor retracted the announcement."
npm run post-edit -- restore  --slug <slug> --text "The vendor confirmed it on 2 November."
```

It prints JSON (`status`, `changes`, `problems`, `warnings`), exits 0 only on `ok`, dates notices itself (UTC, minute), and refuses: changes to `pubDate`/`specimen`/`author`/`draft`, editing old corrections, hand-written withdrawals, backward `updatedDate`, new body links not in `sources`, dead new links, working notes, no-op edits. Notice text ≤ 500 chars, no em dashes. Then commit, `check:candidate`, `npm test`, push, PR. Do not push again during admission.

There is **no `updates/` folder**: follow-ups are either an `update` section on the live post or a new post that links the earlier one.

## Pins (homepage pin card)

`src/data/pins.json`:

```json
{ "mode": "auto",
  "pins": [ { "slug": "a-post", "source": "manual", "state": "active", "pinnedBy": "michel",
              "pinnedAt": "2026-12-09T23:17:04Z", "until": "2026-12-10T01:17:04+02:00" } ] }
```

- Edit only with the CLI (validates, atomic write, prints the card):
  `npm run pin -- <slug> --by <name> [--until <date|timestamp>] [--proposed] [--auto]`, `npm run unpin -- <slug>`, `npm run approve-pin -- <slug>`, `npm run check:pins [-- --strict]`.
- `mode`: `auto` or `approve` (editor's auto pins must be `--proposed` and a person approves). `state`: only `active` shows. `source`: `manual` pins take the two card slots before `auto`; newest `pinnedAt` wins within a kind. `until`: timestamp with offset/`Z`, or bare date = end of that day in Asia/Jerusalem.
- **Who may change it**: Michel (owner lane) or the desk editor App on `eic/pins-<suffix>` in a PR touching only `pins.json`. The Grok, posts, Quill, publisher and Cursor identities all fail `publisher-paths`. An auto-pin cannot ride in a `grok/` article PR.
- **Static-site expiry**: a pin disappears only when the site rebuilds after `until`. The nightly deploy runs at 22:10 UTC (00:10 Israel winter, 01:10 summer); any merge also rebuilds. A pin on an unpublished post is dropped with a warning at build. Breaking-news pins on aitamer.news default to 24 h (owner decision, 9 Dec 2026, to be fine-tuned).
- A pinned post shows a Pinned label on its page and cards (decided at build).
