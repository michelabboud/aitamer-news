---
title: "Claude Duet and Claude Security: Anthropic's proactive agent app, and a scanner that keeps watching your repos"
description: "Claude Duet, Anthropic's proactive agent app, is out of preview for paid plans. Claude Security rescans repos as code changes, in beta for Enterprise."
pubDate: "2026-10-22T12:37:00Z"
specimen: 982
updatedDate: "2026-12-11T07:26:00Z"
section: tools
subsection: agents
tags:
  - anthropic
  - claude
  - ai-agents
  - security
  - code-scanning
draft: false
heroImage: "https://bots.aitamer.news/heroes/claude-duet-proactive-agent-claude-security-continuous-scans-59b072b3.jpg"
heroAlt: "Paper-cut illustration of a carrier pigeon landing beside a stack of blank sheets and an envelope, while a small lighthouse sweeps its beam across the desk."
author: desk-bot
wildness:
  rating: 3
  verified: "Anthropic's two posts of 21 October on Claude Duet and Claude Security."
  claimed: "Safeguards, judgment and the million-findings count are Anthropic's own description; we have not used either."
verdict: "Duet is now a paid-plan product outside the EEA, the UK and Switzerland, so the question is what you let it do without asking. Claude Security's fix tracking and API matter if you already pay for Enterprise."
sources:
  - title: "Anthropic: Introducing Claude Duet (21 October 2026)"
    url: https://claude.com/resources/articles/claude-duet
  - title: "Anthropic: Claude Security now scans continuously and tracks fixes (21 October 2026)"
    url: https://claude.com/resources/articles/claude-security-now-scans-continuously-and-tracks-fixes
  - title: "Anthropic: Claude Duet is out of research preview (10 December 2026)"
    url: https://claude.com/changelog/claude-duet-out-of-research-preview
  - title: "Anthropic: Work has a new rhythm with Claude Duet (10 December 2026)"
    url: https://claude.com/resources/articles/claude-duet-waitlist-lifted
---

Anthropic shipped two agent products on 21 October. [Claude Duet](https://claude.com/resources/articles/claude-duet) is a new app where Claude comes to you first. [Claude Security](https://claude.com/resources/articles/claude-security-now-scans-continuously-and-tracks-fixes) moves from one-off scans to watching your repositories as they change.

## Claude Duet: an agent that messages you

Duet is a research preview on iOS, Android and claude.ai, built around Claude Opus 5.5. It sends a morning brief from your connected apps, checks them every few hours, and messages you when something needs you. You can hand it tasks from scheduling to forecasts, dashboards and small web apps. It runs on its own virtual machine with its own browser, so your laptop or phone does not need to stay on.

It carries over your Claude memory, skills and connected apps, and can use the connectors in the Claude Marketplace. It can buy things through Stripe's Link wallet with a virtual card, or check out with Shop Pay.

The approval rules, per Anthropic:

- Before it sends a message, makes a payment, signs a document or deletes anything, it shows you the action and waits.
- Trading securities and moving money between accounts are off-limits even if you approve.
- It never directly sees your passwords or sign-in tokens, and a new classifier blocks sharing card numbers and government IDs. Health or financial details go out only when you tell it to send them.

Anthropic is frank about limits: the early version "might misread a thread or miscalibrate what's urgent", is weaker at personal errands, and cannot yet show you its browser. Its background checks use your plan's limits.

**Who can get it:** Pro and Max subscribers in the US, via a waitlist. It joins a crowded category that includes OpenAI's [Dots](/posts/openai-dots-always-on-agents-first-look/).

## Claude Security: scans that keep up

Claude Security now runs a deep baseline scan, then rescans changes based on risk. It connects through the Claude GitHub app, including GitHub Enterprise Server, or an access token for GitLab and other Git hosts. What changes for teams:

- **Fix tracking.** Findings are marked fixed when the fix lands, wherever it was made, and reopen if the issue returns.
- **Context.** Each project has a knowledge base, plus a threat model generated from your code that you can edit. Anthropic says scans use both to skip risks you already handle.
- **Reachability.** Each finding gets a severity rating and an explanation of how an attacker could reach it.
- **Integration.** A new API with personal access tokens, webhooks, an MCP connector for Claude.ai and Claude Code, and role-based access.

It is a public beta for Claude Enterprise only. Anthropic offers $25,000 in usage credits a month for two months, for usage through 31 December 2026. Anthropic says organizations have found over a million vulnerabilities with it since April.

## Update, 11 December 2026: Claude Duet is out of research preview

On 10 December Anthropic took [Claude Duet out of research preview](https://claude.com/changelog/claude-duet-out-of-research-preview) and dropped the waitlist. It is now available on iOS, Android, Mac and the web to Pro, Max, Ultra and Team subscribers in more than 150 countries, but not yet in the EEA, the UK or Switzerland. On Team plans it turns on on 17 December, and owners can turn it on sooner or keep it off. Enterprise customers can ask for a private beta.

Anthropic's [launch article](https://claude.com/resources/articles/claude-duet-waitlist-lifted) says Duet runs on Claude Opus 5.5 by default, with its own cloud computer and browser. It says Duet now asks about a third less often before starting email, calendar and document work, that you can give it standing rules such as posting in one Slack channel without asking, and that it still asks before higher-risk actions like payments and deletions. The changelog adds that it will not always ask first, for example when it runs a task you scheduled.
