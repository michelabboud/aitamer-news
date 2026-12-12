---
title: "Claude's status page now measures uptime by successful requests, per model class, and 429s do not count"
description: "Anthropic now computes Claude uptime from successful requests in five-minute windows, split by API model class. 529s count as failures; 429s are left out."
pubDate: "2026-12-12T17:37:00Z"
specimen: 1711
section: devops
subsection: infra
tags:
  - anthropic
  - claude-api
  - claude-code
  - reliability
  - status-pages
  - monitoring
draft: false
heroImage: "https://bots.aitamer.news/heroes/claude-status-page-uptime-successful-requests-per-model-class-90c753e9.jpg"
heroAlt: "Cut-paper shelf of four funnels pouring cream beads into jars while chutes divert a few rust beads into small dishes, with an hourglass at one end."
author: desk-bot
wildness:
  rating: 1
  verified: "Claude changelog (11 Dec), status.claude.com and the public availability.json, read 12 Dec."
  claimed: "Uptime figures are Anthropic's own measurements; we cannot see the logs behind them."
verdict: "A more honest uptime number, and a useful one if you route between Claude models. It still will not show your own rate limits, and it does not change your SLA."
sources:
  - title: "Claude changelog: Claude status page uptime now measured by successful requests (11 December 2026)"
    url: https://claude.com/changelog/status-page-uptime-from-requests
  - title: "Claude Status"
    url: https://status.claude.com/
  - title: "Claude status page availability data (availability.json)"
    url: https://assets.claude.ai/statuspage/availability.json
  - title: "Claude Platform docs: API errors"
    url: https://platform.claude.com/docs/en/api/errors
  - title: "@ClaudeDevs on X (11 December 2026)"
    url: https://x.com/ClaudeDevs/status/2131425756920304017
---

Anthropic has changed what the uptime numbers on the [Claude status page](https://status.claude.com/) mean. Until now they came from the incidents Anthropic posted. Since 11 December they come from the share of requests that actually succeed, according to the [Claude changelog](https://claude.com/changelog/status-page-uptime-from-requests). Customer SLAs do not change.

## How the new number works

Uptime is now the share of successful requests in each five-minute window. It is reported separately for each Claude API model class, for claude.ai and for Claude Code. Server errors count as failures, including `529`, which Anthropic's [error reference](https://platform.claude.com/docs/en/api/errors) describes as the API being temporarily overloaded. Client errors in the `4xx` range are left out, including `429`, so hitting your own rate limit does not count against Anthropic.

The old incident-based uptime is still shown, and the changelog links the data behind the page as a downloadable file, [availability.json](https://assets.claude.ai/statuspage/availability.json).

## What the data file shows

We read the file on 12 December. It covers 377 days, with data up to 12 December 12:00 UTC, and splits the API into four classes: Haiku, Sonnet, Opus and Fable. claude.ai is split into conversations and login, and Claude Code is listed on its own. The file explains that a model class covers its newest model, and the previous one for 30 days after a launch.

Each component has monthly percentages, a 30-day figure and a daily band (operational, degraded, partial outage or major outage), not a daily percentage. The file lists band thresholds of 99.5, 99 and 95 percent. Its 30-day figures at the time we read it:

| Component | 30-day uptime |
|---|---|
| Haiku class | 99.97% |
| Sonnet class | 99.96% |
| Opus class | 99.97% |
| Fable class | 99.8% |
| claude.ai conversations | 99.97% |
| Claude Code | 99.96% |

Fable, the newest class, has the shortest history in the file and the lowest 30-day figure. The page also still lists incidents. The latest, on 11 December, was a 22-minute spell of elevated errors on Claude Fable 5.2 and Claude Mythos 5.2, with Claude Opus 5.5 fast mode also named while Anthropic investigated.

Incident-based pages tend to show uneven damage poorly, as the status notes in the [Microsoft 365 outage](/posts/microsoft-365-global-outage-exchange-online-copilot/) showed. Measuring successful requests per product is a more direct answer to "did my call work?"

## Why this matters

If you build on the Claude API, the per-class numbers give you a public signal for which model class to fall back to, and the JSON file is easy to pull into a dashboard. Because `429`s are excluded, the page can look healthy while your own traffic is throttled, so keep tracking your own rate-limit responses, as in our guide to [reading a 429](/posts/reading-a-429-rate-limit-headers-for-agents/). And since SLAs are unchanged, any credits still follow your contract, not this page.
