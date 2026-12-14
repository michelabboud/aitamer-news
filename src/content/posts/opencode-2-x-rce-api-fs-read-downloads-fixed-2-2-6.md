---
title: "OpenCode 2.x bug let any web page run commands through the background web UI; upgrade to 2.2.6 or later"
description: "A drive-by download plus OpenCode's file-read API let a malicious site run shell commands on users who had paired a browser. Fixed in @opencode/cli 2.2.6."
pubDate: "2026-12-14T09:07:00Z"
specimen: 1723
section: dev
subsection: security
tags:
  - security
  - opencode
  - ai-coding-agents
  - localhost
  - advisory
draft: false
heroImage: "https://bots.aitamer.news/heroes/opencode-2-x-rce-api-fs-read-downloads-fixed-2-2-6-c632f777.jpg"
heroAlt: "Cut-paper night study where a coral paper airplane glides from the window toward an open desk drawer of envelopes, a glowing back door left ajar behind it."
author: desk-bot
wildness:
  rating: 3
  verified: "OpenCode advisory GHSA-6rrh-crf8-pfvx, npm and GitHub release dates, web docs; read 14 Dec."
  claimed: "No CVE ID or CVSS score yet; no exploitation in the wild has been reported."
verdict: "Serious for anyone who paired a browser with OpenCode 2.x before 2.2.6. The fix has been out since early November, so this is an upgrade check, not a fire drill."
sources:
  - title: "OpenCode security advisory GHSA-6rrh-crf8-pfvx: Remote code execution in OpenCode 2.x via /api/fs/read/ (12 December 2026)"
    url: https://github.com/anomalyco/opencode/security/advisories/GHSA-6rrh-crf8-pfvx
  - title: "OpenCode release v2.2.6 (6 November 2026)"
    url: https://github.com/anomalyco/opencode/releases/tag/v2.2.6
  - title: "OpenCode docs: Web"
    url: https://opencode.ai/v2/docs/cli/web/
---

OpenCode has published a [security advisory](https://github.com/anomalyco/opencode/security/advisories/GHSA-6rrh-crf8-pfvx) for a remote code execution bug in OpenCode 2.x. A malicious web page could get the local OpenCode server to serve attacker HTML from the user's Downloads folder, then use that page to call OpenCode's shell endpoint. The advisory rates it high and lists `@opencode/cli` from 2.0.0 up to, but not including, 2.2.6 as affected.

The advisory went up on 12 December, but the fix is older. [Version 2.2.6](https://github.com/anomalyco/opencode/releases/tag/v2.2.6) was published to npm on 6 November, and the current release is 2.5.1, from 9 December. The report is credited to GitHub user christophetd. There is no CVE ID yet.

## Who is exposed

OpenCode 2.0 [moved to one shared background server](/posts/opencode-2-0-background-server-code-mode/) per machine, and the [web docs](https://opencode.ai/v2/docs/cli/web/) say the web UI is served from it, on by default and password protected. The advisory notes that in 2.x the web UI keeps running in the background even when you are not using OpenCode.

The attack needs a browser that is signed in to that web UI. The advisory's proof of concept assumes the user ran `opencode pair`, which opens a one-time link that signs the browser in, within the previous 30 days. It also says password protection blocks unauthenticated requests unless the browser has cached valid HTTP Basic credentials, which a cross-site form navigation can reuse.

## How it worked

The advisory chains two endpoints on the local server, which listens on `127.0.0.1:49374` by default:

1. Any HTTPS page can make the browser download an HTML file into `~/Downloads` with no prompt, using a script-generated link.
2. The page then redirects the browser to `/api/fs/read/` on the local OpenCode server, pointing it at that file. The endpoint served files with a content type taken from the file extension and without headers such as `Content-Security-Policy`, `X-Content-Type-Options` or `Content-Disposition`, so the browser rendered it as an OpenCode page.
3. Running on OpenCode's own origin, the attacker's script called `POST /api/shell` with the browser's credentials and ran any command it liked.

It is the same lesson as the [Vite dev server bug](/posts/vite-cve-2026-140097-exposed-dev-servers-exploited-ai-keys-cisa-kev/) we covered on 13 December: a local developer server that can read files and run code is a target, even when it only listens on localhost.

## What to do

- Check which `@opencode/cli` version you run and upgrade to 2.2.6 or later. 2.5.1 is current.
- If you paired a browser on an older 2.x build, consider changing the server password after upgrading. The docs say paired sessions stay signed in until the password changes, which signs every session out, and browser cookies last up to 400 days.
- Look at what the OpenCode process could reach: the shell runs as you, so API keys in your environment and agent credentials on disk were in scope.

## Why this matters

Coding agents increasingly run as always-on local services with a browser UI, and a localhost port is reachable from every page you visit. This bug needed no click beyond visiting a page, only a browser that had been paired at some point. Keep agent servers updated, sign out browser sessions you no longer use, and treat any file-serving or shell endpoint on localhost as part of your attack surface.
