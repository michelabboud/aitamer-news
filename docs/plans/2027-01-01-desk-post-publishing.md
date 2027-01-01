# The desk publishes posts from its own branches

Status: draft for Michel's decision. Nothing is built by this document. Written 2027-01-01 against `main` at a45c4c3.

The idea itself was approved on 2026-10-31, in [the top nav and pinning plan](2026-10-31-top-nav-and-pinning.md) ("The desk publishes posts too"). Its delivery order gives this part a pull request of its own, which was never opened. This document updates the design, because the numbering and publishing rules have moved since.

## Why

The desk editor App can pin posts (ADR 0050) but cannot submit one. Article submissions reach automatic numbering only from the Grok App and from owner-account Cursor branches (ADR 0035 and ADR 0055).

## What exists today

- The App `aitamer-desk-editor` is installed, its account id is in `EIC_ACTOR_ID`, and a branch rule reserves `eic/*` for it.
- `scripts/check-publisher-paths.mjs` accepts its `eic/pins-*` branches, and nothing else from it. Its own comment says that desk posts need a separate reviewed change.
- `scripts/specimen-admission.mjs` knows three lanes: Grok, Cursor, and a Quill lane that is switched off.

## What changed since the approval

- The October plan let desk pull requests append to the specimen ledger. The rule now in `AGENTS.md` is that only the trusted workflow writes numbers and the ledger. Desk posts must follow that rule, so the ledger leaves this lane.
- New heroes need a JPEG and a WebP, both uploaded and checked before submission.

## Scope

1. A lane for `eic/posts-<suffix>` branches from the desk editor App: added or modified `src/content/posts/<slug>.md` files only.
2. Automatic numbering, checks and merge for those pull requests, the same as for a Grok article.
3. Tests for every refusal.

**Out of scope:** pins and posts in one pull request, series rows, diagrams, lesson kits, author profiles, deletions and renames, and switching on the Quill lane.

## Design

- The author and the sender must both be the App, by numeric id. The branch must be in this repository, and the pull request must not be a draft.
- Admission pins the App's id in code on `main`, as it does for the other lanes. A repository variable alone must not grant automatic merging.
- There must be one switch that closes the lane in both the path check and admission, with a test that proves both close.
- The byline must be an existing AI writer or bot, never a person, as in the Grok lane.

## Steps

1. ADR for the lane, naming which existing rules it copies and which it does not.
2. Path check and admission change in one pull request, with refusal tests, merged with the lane closed.
3. Independent security review.
4. Open the lane with one real post, and watch it through numbering, merge and deploy.

## Done when

- One desk post goes live with no manual step after submission.
- Tests refuse a wrong author, sender, branch, path, file mode, human byline, ledger edit or mixed pull request.
- Existing Grok and Cursor submissions behave exactly as before.

## Decisions for Michel

1. **Still wanted?** Grok and Cursor publish daily now, and the October plan expected the desk to move to its own server later.
2. **Who writes:** any AI writer or bot, or a fixed list of the desk's own?
3. **Merging:** automatic like Grok, or does Michel merge desk posts during a trial?
