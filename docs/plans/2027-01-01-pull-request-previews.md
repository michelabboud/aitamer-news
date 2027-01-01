# A preview site for each pull request, with picture comparison

Status: draft for Michel's decision. Nothing is built, and no `PLAN.md` row marks this approved. Written 2027-01-01 against `main` at a45c4c3.

## Why

Two `BACKLOG.md` ideas from 2026-09-28, previews and visual checks, point at the same gap. A design change can be seen only by building it locally or by merging it. The smoke test catches a broken page but not an ugly one: the backlog's own example is a lead story cut in half, which would have passed. ADR 0014 left previews for a person to look at as a later step.

## What exists today

- `deploy-pages.yml` uploads each merged commit to a Cloudflare Pages preview, tests it, and then deploys production. This happens after the merge, and nobody is sent to that address.
- `check-posts.yml` builds the whole site on every pull request and throws the result away.
- There is no screenshot comparison. The browser checks that exist test behavior.

## Scope

1. A link on a pull request that changes the site's code or styles, opening that version of the site.
2. Screenshots of a few key pages at phone and desktop width, compared with `main`, with the differences attached to the run.
3. Removal of the preview when the pull request closes.

**Out of scope:** previews for article pull requests (about a dozen posts a day need none), a permanent staging site, and any automatic merge.

## Design

- The build and the upload are separate jobs. The pull request's code is built with no credentials. A second workflow, which comes from `main`, takes the finished files and uploads them. Code from a pull request never runs next to a deploy credential.
- Only branches in this repository get previews. Forks do not.
- Preview addresses are public by default on Cloudflare Pages, with [`noindex` set and an option to require sign-in](https://developers.cloudflare.com/pages/configuration/preview-deployments/). A scheduled post is not built before its time, so a preview shows no more than the public repository does.
- Forms and comments on a preview stay inert, since the Workers accept only the real site.
- Screenshots use fixed dates and hide the clock, counts and changing cards, or every run would differ.
- A picture difference is a note for a person to look at. It does not block a merge.

## Steps

1. ADR, including the split between build and upload.
2. Previews for one path first: `src/styles/`, `src/components/` and `src/layouts/`.
3. Screenshots of home, News, a habitat, an article, a lesson, a series and search.
4. Review the noise after two weeks. Keep, tune or drop the comparison.

## Done when

- A style change shows a working link and its picture differences before the merge.
- A test shows that a fork and an article pull request get neither.
- The normal checks take no longer than they do today.

## Decisions for Michel

1. **Who can open a preview:** anyone with the link, or only after sign-in through Cloudflare Access?
2. **Credential:** may a second workflow hold a token that can upload to the Pages project?
3. **Where to start:** previews and pictures together, or previews alone (recommended)?
