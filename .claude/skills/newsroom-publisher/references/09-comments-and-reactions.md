# 09. Comments and reactions

> Reference implementation: aitamer.news. Paths, hosts, identities, ids and ADR numbers in this chapter are that site's. On another site, take each value from its `sites/<site>.md` and treat the rule, not the name, as the standard.

Repo truth: `POST.md` §8, §8a, §9; `ARCHITECTURE.md` ("The comment form and the comments Worker", "Reading comments and reaction totals from the data host"); ADR 0006 (superseded), 0047; `src/content/comments/README.md`, `src/content/reactions/README.md`.

## Architecture (comments are live, reactions are off)

```
reader --(POST form: slug, name, text, desk_extra honeypot, cf-turnstile-response, elapsed)-->
   comments Worker https://comments.aitamer.news/   [desk's PRIVATE repo; not in this repo]
      -> desk database + moderation app (approve / delete)
      -> on approval publishes to the data host https://data.aitamer.news/:
           v1/comments/<slug>.json        (contract v1)
           v1/comments-index.json         (counts + 60 newest, contract v1)
story / home / Campfire page --(browser fetch, no credentials, no redirects, 10 s timeout)--> data host
```

- `src/lib/site.ts`: `COMMENTS_SOURCE = 'r2'`, `COMMENTS_DATA_BASE` (default data host; override `PUBLIC_COMMENTS_DATA_BASE`), `COMMENTS_ENDPOINT` (override `PUBLIC_COMMENTS_ENDPOINT`), `TURNSTILE_SITE_KEY`, `REACTIONS_LIVE = false`, `REACTIONS_SOURCE = 'baked'`.
- Form: `src/components/CommentForm.astro`; plain `<form method="post">` that works without script (Worker answers 303 to `/posts/<slug>/?commented=1#comment-held`); Turnstile action `comment`; no Turnstile key means "commenting is not set up yet".
- Reader: `CommentsLive.astro`, `CommentIndexLive.astro`, `src/lib/data-host.ts`, `src/lib/comments-client.ts`, `src/lib/comment-dom.ts` (DOM calls only; no `innerHTML`, a test greps for sinks), `validateCommentFile`/`validateCommentsIndex`. 404 = no comments; other failures show a retry.
- Build writes `/comments/threads.json`: `{version:1, generatedAt, threads:{<slug>:"open"|"closed"}}` for live posts; the Worker refuses comments for closed or unknown slugs.
- CSP adds the data origin to `connect-src` (`scripts/csp-headers.mjs`). Trade-off: comments are not in first HTML or JSON-LD.

## Contracts (site-owned, published as JSON Schema)

- Comment file `v1/comments/<slug>.json`: `{version:1, slug, generatedAt, comments:[{id ULID, name 1–60, text 1–2000 plain, at, signedIn?}]}`, 1–2,000 comments oldest first, no file when none, never emails/IPs/hashes/notes. `/contract/comments.schema.json`.
- Index `v1/comments-index.json`: `{version:1, site, generatedAt, counts{slug:n}, recent[≤60]}` with 8 ordering rules. `/contract/comments-index.schema.json` (v1 frozen by snapshot test).
- Reactions `{version:1, slug, reactions:[{id, n}]}` sorted by id, 7 reactions (`REACTIONS` in `src/lib/reactions.ts`: Love, Wow, Funny, Angry, Skeptical, Overhyped, Underrated). `/contract/reactions.schema.json`.

## What bots and editors do

- **Never** hand-edit or commit comment/reaction files; the lanes that used to land them are closed (`publisher-paths` refuses the publisher any path).
- Close a thread: add `comments: { closed: true }` via an edit PR. Withdrawn posts are closed automatically. Published comments stay.
- Remove a comment: the desk's moderation tool **delete** command (erases it in the desk DB and rewrites the data-host file). Comments from before the flip remain in public git history.
- Renaming a slug orphans its comments: never rename.
- Changing the form, reader, contracts or CSP is site code: owner lane, new snapshot for additive change, `v2` for breaking change.

## Local testing

- `npm run dev` with `PUBLIC_COMMENTS_DATA_BASE=<local fixture server>` and `PUBLIC_COMMENTS_ENDPOINT=http://localhost:8788/` (local copy of the desk Worker, not in this repo).
- Contact Worker locally: `npm run dev:contact` with a git-ignored `workers/contact/.dev.vars` (placeholder recipient, `ALLOW_LOCAL_ORIGINS=true`), then `PUBLIC_CONTACT_ENDPOINT=http://localhost:8787/ npm run dev`.
- Checks: `npm run check:comments`, `npm run check:reactions` (both in `check:posts`), unit tests in `src/lib/comment*.test.ts`, `src/lib/comments-*.test.ts`, `src/lib/reaction*.test.ts`.
