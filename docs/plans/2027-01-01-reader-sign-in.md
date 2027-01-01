# Reader sign-in with Google and GitHub

Status: draft for Michel's decision. Nothing is built, and no `PLAN.md` row marks this approved. Written 2027-01-01 against `main` at a45c4c3.

## Why

`PLAN.md` lists "Google/GitHub sign-in" as v0.4.0, after own comments and R2 media. Both of those are live. Readers still have no account: a comment carries a typed name, and saved articles stay in one browser.

## What exists today

- The site is static. Comments go to a Worker on `comments.aitamer.news`, whose code is in the desk's private repository. Approved comments are read from `data.aitamer.news` without credentials (ADR 0047).
- `ReaderLibrary.astro` keeps saved articles, recent reading and text settings in the browser, with a JSON backup. It never leaves the device.
- `privacy.astro` and `terms.astro` both say that the site runs no reader accounts.
- The Content-Security-Policy is enforced and built from the pages (ADR 0048), so a vendor's sign-in script would need new script and frame origins.

## Scope

1. Sign in, sign out, and sign out everywhere, for aitamer.news only.
2. A signed-in reader's comment carries a stable account behind a display name they choose.
3. A small account page: change the display name, export the data, delete the account.
4. New privacy and terms text, in the same release.

Reading stays open to everyone, with no account.

**Out of scope, each a later plan:** saved articles synced between devices, reactions tied to an account, members-only pages, payments, and forum accounts (ADR 0013 rules those out).

## Design

- One new Worker holds sign-in and sessions, with its own D1 database. This is the same shape as the contact Worker: one small Worker for one job.
- The browser is redirected to the provider and back. No vendor script runs on any page.
- Use a maintained library (Better Auth is the first candidate) rather than hand-written OAuth. Vet it in `docs/reports/` first, as was done for Pagefind and parse5.
- Ask the providers for a public profile only. Do not ask for an email address.
- The session cookie is host-only, `Secure` and `HttpOnly`. Every request that changes something must come from exactly `https://aitamer.news`.
- The comments Worker asks the sign-in Worker who the reader is through a service binding. Comments store the account id, never an email address.
- Any change to the public comment contract is additive, so v1 and v2 readers keep working.
- A page makes an account request only after the reader has signed in once, so anonymous reading costs nothing extra.

## Steps

1. ADR: where the session lives, what is stored, and for how long.
2. Dependency report for the chosen library.
3. Sign-in Worker, D1 schema and tests, deployed on a test hostname with separate OAuth apps.
4. Comments Worker change, in the desk's repository.
5. Site change: a sign-in control in the comment form, the account page, and the privacy and terms text, behind one flag that ships off.
6. Security review, then the flag.

## Done when

- Sign-in, sign-out and a revoked session work in Chromium, Firefox and Safari, with a keyboard and with a screen reader.
- A request from another origin, and a return address outside the site, are both refused by a test.
- Deleting an account removes its rows, and its comments follow the rule chosen below.
- A build with the flag off is identical to today's.

## Decisions for Michel

1. **Providers:** Google only, or Google and GitHub? `PLAN.md` says both.
2. **Anonymous comments:** keep them beside signed-in ones, or require an account to comment?
3. **Deleted accounts:** remove their comments, or keep the text under "deleted reader"?
4. **Session address:** the comments host, which is the smaller change, or aitamer.news itself, which members-only pages would need later?

Registering the OAuth apps and creating the database are Michel's steps.
