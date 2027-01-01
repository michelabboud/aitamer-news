# The desk admin App proposes template changes

Status: draft for Michel's decision. Nothing is built by this document. Written 2027-01-01 against `main` at a45c4c3.

Michel asked for this App on 2026-10-31 ("the admin should also manage the template in news"). It exists, and its lane in this repository is listed as still to do in [the App report](../reports/2026-10-31-desk-editor-app.md).

## Why

The App `aitamer-desk-admin` can create `admin/*` branches, but every pull request it opens here fails the required `publisher-paths` check. So template work still goes through Michel's own account.

## What exists today

- The App is installed on this repository and on the template repository. `ADMIN_ACTOR_ID` is set, and a branch rule reserves `admin/*` for the App and administrators.
- The App is not on the list that may update `main`, so it cannot merge its own pull requests. Michel merges them.
- `scripts/check-publisher-paths.mjs` has no admin lane.

## Scope

1. An `admin/<suffix>` lane in the path check for pull requests opened by that App.
2. The allowed and refused paths from the October report, each with a test.
3. Michel stays the only one who merges them.

| Allowed | Refused |
|---|---|
| `src/components/`, `src/layouts/`, `src/styles/`, `src/pages/`, `src/assets/` | `.github/`, `scripts/`, `workers/`, `functions/` |
| Images and fonts in `public/` | `src/content/`, `src/data/` |
| | `package.json`, the lockfile, `astro.config.mjs`, `wrangler.toml`, `public/_headers`, `public/_redirects` |

`functions/`, `public/_redirects` and everything else not in the left column are refused by default. The October list did not name them because the lane was only sketched.

**Out of scope:** automatic merging, changes to the template repository's rules, version and changelog edits, and any change to `src/lib/`.

## Design

- It has the same shape as the pins lane (ADR 0050): numeric author and sender, same repository, a strict branch name, plain files only, and a whole-pull-request refusal when one path is outside the list.
- Unsetting `ADMIN_ACTOR_ID` closes the lane at once.
- Deletions and renames inside the allowed folders are permitted, because template work needs them. They are listed in the check's output so that the reviewer sees them.
- The ordinary `check` job still has to pass: tests, build, policy and links.

## Steps

1. ADR for the lane.
2. Path check, workflow variable and tests, in one pull request.
3. Independent security review.
4. One small real template change through the lane, merged by Michel.

## Done when

- The App's own style change passes the checks and waits for Michel.
- Tests refuse every path in the right column, a wrong sender, a symlink, and an executable file.
- No other lane's result changes.

## Decisions for Michel

1. **Still wanted?** December's template changes went in through Michel's own account.
2. **`src/lib/`:** many template changes touch it, but it also holds publishing and data rules. Keep it refused (recommended), or allow named files?
3. **Version and changelog:** Michel adds them at merge, or the lane may edit `VERSION` and `CHANGELOG.md`?
4. **Previews:** wait for pull request previews first, so that each change can be looked at before merging?
