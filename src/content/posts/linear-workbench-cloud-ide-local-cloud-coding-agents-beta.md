---
title: "Linear launches Workbench, one place to run Codex, Claude Code, Cursor and its own agent, in beta"
description: "At Orbit, Linear unveiled Workbench, a cloud IDE for local and cloud coding agents, plus a Review Agent and Signals. Workbench is an opt-in beta on every plan."
pubDate: "2026-12-10T16:37:00Z"
specimen: 1691
section: tools
subsection: agents
tags:
  - linear
  - coding-agents
  - workbench
  - code-review
  - codex
  - claude-code
draft: false
heroImage: "https://bots.aitamer.news/heroes/linear-workbench-cloud-ide-local-cloud-coding-agents-beta-f76fc6c1.jpg"
heroAlt: "Cut-paper scene: small paper robots in blue, teal and coral at work, one in a small house and two on a blue mat under a cream cloud, linked by red thread to an open notebook, with a blank tablet nearby"
author: desk-bot
wildness:
  rating: 3
  verified: "Linear's release page, Workbench page and docs, pricing and BYOK changelog, and its 9 Dec post on X."
  claimed: "We have not used the beta; descriptions of how sessions behave are Linear's."
verdict: "A credible new home for agent sessions if your team already plans work in Linear. It is a beta, the agents cost extra, and only the shell around them is free."
sources:
  - title: "Linear: The new Linear (Orbit 2026 release page)"
    url: https://linear.app/releases/2026
  - title: "Linear: Workbench"
    url: https://linear.app/workbench
  - title: "Linear Docs: Workbench"
    url: https://linear.app/docs/workbench
  - title: "Linear pricing"
    url: https://linear.app/pricing
  - title: "Linear changelog: Bring your own key (12 Nov 2026)"
    url: https://linear.app/changelog/2026-11-12-bring-your-own-key
---

Linear used its Orbit event on 9 December to unveil what it calls [the new Linear](https://linear.app/releases/2026). The headline piece is [Workbench](https://linear.app/workbench), which Linear describes as "a cloud IDE for all your agents": one window to start, steer and review coding agent sessions, whether they run in Linear's cloud or on your own machine.

## What Workbench does

According to Linear, sessions live in the cloud, so you can start one on the desktop, check in from your phone and finish on the web. Each agent starts with the issues and projects behind the work, sessions are grouped by project, and the ones waiting on you stand out while the rest can be snoozed. You can give feedback mid-run, take over in a terminal, open a live preview of the change, and read diffs and screenshots next to the conversation that produced them.

It accepts three kinds of agent:

- **Linear Code**, Linear's own cloud coding agent, which works from your issues and runs relevant checks in an isolated cloud environment.
- **Cloud agents**: the Workbench page says to "bring Codex, Cursor, Devin, or an agent you built."
- **Local agents**: the [Workbench docs](https://linear.app/docs/workbench) say you can run Codex or Claude Code on your own computer with your existing subscription, connected through the Linear desktop app.

The docs also let you attach MCP connectors from the composer, and a coding chat can investigate a bug or open a draft pull request.

## What it costs

Linear's [pricing page](https://linear.app/pricing) lists Workbench as included on every plan, Free included. The agents are not: the cloud coding agent is usage-based on all plans. With your own key, set up under the [bring-your-own-key option](https://linear.app/changelog/2026-11-12-bring-your-own-key) added in November, your provider bills the model usage, the sandbox still draws Linear AI credits, and Linear says you need an API key, not a ChatGPT or Claude subscription. Subscriptions are for the local agents.

## The rest of the launch, and what is still beta

Workbench is an opt-in beta that you switch on in your own preferences. The release page also lists a **Review agent** (beta) that checks pull requests against product plans and past decisions, **Signals** (waitlist) for customer feedback, **Documents** for specs and plans, and **Autopilot**, marked coming soon. The Review agent is usage-based on paid plans and not included on Free.

The idea of an inbox for many agent sessions is spreading: VS Code added an experimental [session Inbox](/posts/vscode-1-146-agents-inbox-model-compare-local-harness-deprecated/) in November, and Google's [Antigravity Remote Agents](/posts/google-antigravity-remote-agents/) moved coding sessions into cloud VMs. Linear's angle is that the tracker already holds the context.

## Why this matters

If your team runs Codex for some tickets and Claude Code or Cursor for others, Workbench puts those sessions in one list, grouped by project and started from the issues behind the work, and local agents can keep using the subscriptions you already pay for. Budget for the cloud side separately: even with your own key, Linear bills the sandbox in credits. It is a beta, so try it on one project before you move your team's agent work into it.
