# A collector for Content-Security-Policy reports

Status: draft for Michel's decision. Nothing is built, and no `PLAN.md` row marks this approved. Written 2027-01-01 against `main` at a45c4c3.

## Why

`BACKLOG.md` (2026-09-26) marks this "needs Michel". The site's Content-Security-Policy, the list of what a page may load, has been enforced since ADR 0048. When the policy stops something that should work, such as a form, an embed or analytics, only that reader's browser console knows. Today a problem is found when someone runs a browser check or a reader writes in.

## What exists today

- `scripts/csp-headers.mjs` writes the policy from the built pages, and `check:csp` confirms that the built pages fit it.
- Nothing tells the desk about a block that happens in a reader's browser.

## Scope

1. A small Worker that receives the browsers' reports and keeps daily totals.
2. The two policy directives that tell browsers where to send them.
3. A short daily summary for the desk when something new appears.

**Out of scope:** any other kind of browser error report, a dashboard, and an outside reporting service.

## Design

- Send both `report-to` and the older `report-uri`. MDN marks [`report-uri` as deprecated](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/report-uri), and browsers that know `report-to` ignore it, so the pair covers old and new browsers.
- Anyone can send a false report, so each one is treated as untrusted text. The Worker limits size and rate, accepts only the known fields, and answers every sender the same way.
- It keeps the day, the page's path, the directive and the blocked host, with a count. It drops query strings, script samples, browser details and network addresses.
- Reports caused by browser extensions are common. Known extension schemes are dropped and the rest is grouped.
- The policy already has a 2,000-character line limit in the build. The new directives must fit, and the existing check will say so.

## Steps

1. Worker with tests, on its own hostname, like the contact Worker.
2. Privacy page sentence that says what a report holds.
3. Directives added to the policy, and to `check:csp`.
4. One week of reading the totals by hand before any summary is sent.

## Done when

- A page built with a deliberate violation shows up in the totals, in Chromium, Firefox and Safari where each sends reports.
- A test shows that no address, query string or script text is stored.
- An ordinary page view sends nothing.

## Decisions for Michel

1. **Build it at all?** The other choice is to keep relying on browser checks before each release.
2. **How long to keep totals:** 30 days (recommended) or longer?
3. **Where the summary goes:** the desk's email, or only a page someone opens?
