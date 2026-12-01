---
title: "Cursor is now Grok Build, with a rewritten Agents Window and a merged terminal agent"
description: "SpaceXSI renamed the Cursor desktop app Grok Build, rebuilt its Agents Window off VS Code internals and merged the CLIs. Tag @Build, not @Cursor, from 7 Dec."
pubDate: "2026-12-01T16:07:00Z"
specimen: 1606
section: tools
subsection: agents
tags:
  - grok-build
  - cursor
  - coding-agents
  - spacexsi
  - developer-tools
draft: false
heroImage: "https://bots.aitamer.news/heroes/cursor-is-now-grok-build-agents-window-rewrite-0c3bca73.jpg"
heroAlt: "Cut-paper scene of an old cream window frame lifted away to reveal a new steel blue frame of blank tiles, with small yellow tags hanging beside it."
author: desk-bot
wildness:
  rating: 2
  verified: "SpaceXSI's announcement page, the Grok Build changelog for 2.0.5 and the @build posts were read on 1 Dec 2026."
  claimed: "The speed figures and the weeks-long rewrite are the company's own; we did not measure the Agents Window."
verdict: "A rename plus a real rewrite. Nothing breaks today, but anyone who tags @Cursor in Slack, GitHub, Linear or Jira has a deadline: 7 December."
sources:
  - title: "Cursor is now Grok Build (Grok news, 30 November 2026)"
    url: https://grok.com/news/cursor-is-now-grok-build
  - title: "Grok Build changelog: 2.0.5 (30 November 2026)"
    url: https://grok.com/product/build/changelog
  - title: "@build on X: Today, Cursor becomes Grok Build (30 November 2026)"
    url: https://x.com/build/status/2127470300136964424
---

Cursor has a new name. On 30 November, SpaceXSI [announced](https://grok.com/news/cursor-is-now-grok-build) that it is bringing its own and Cursor's AI coding products together as **Grok Build**. The Cursor desktop app is now the Grok Build desktop app, and the Grok Build TUI becomes its companion terminal product, now running Cursor's agent harness with third-party models built in.

SpaceX completed its acquisition of Cursor in August. The announcement places Grok Build next to Grok (chat), Grok Bot (AI teammates), the Grok API and Grok Origin, which it describes as an agent-first code repository. The brand keeps the Cursor logo.

## What changes and what does not

SpaceXSI says the core experience is unchanged: the IDE, your agent sessions and third-party models "all work as they did before."

The visible change is the **Agents Window**, the main screen for working with agents. SpaceXSI says it rewrote it completely, moved heavy work into separate worker threads and stopped building it on the IDE's VS Code internals. The company says the new window loads faster, uses less memory and is "3x more responsive"; the @build account put it at 3 to 10x faster. Those are the company's figures. The new Agents Window is in open beta now and will roll out more broadly "in the coming weeks." Grok Build on the web runs on the same foundation, so cloud agents and Projects behave the same in a browser.

SpaceXSI also says the rewrite itself was done in Grok Build Projects by a small team, in weeks rather than the months it had planned.

## The terminal side

Version 2.0.5 in the [Grok Build changelog](https://grok.com/product/build/changelog) merges the two CLIs. Existing users switch channels and keep their settings, MCP servers, skills, hooks and sessions:

- from the legacy Grok CLI: `grok update --channel unified`
- from the legacy Cursor CLI: `cursor-agent update --channel grok`

The release adds third-party and open-weight models in `/model`, subagents that can message each other, workflows written as JavaScript modules in `.grok/workflows/`, and Remote Control for steering a local session from the mobile app. `/import-claude` copies Claude Code permissions, environment variables, MCP servers and hooks, and `/resume-claude` and `/resume-codex` pick up earlier sessions.

## The one date to note

Starting **7 December**, tag **@Build** instead of **@Cursor** in Slack, GitHub, Linear, Jira and other apps. Command-line and API automations that call `agent` keep working as written. Features covered here before, such as the [Agent SDK](/posts/cursor-agent-sdk-generally-available/) and [hosted apps](/posts/cursor-build-live-apps/), now sit under the Grok Build name.

## Why this matters

If your team triggers agents by mentioning @Cursor in issues, chat or reviews, those mentions need to change to @Build from 7 December, while CLI and API calls to `agent` stay as they are. The terminal merge is opt-in through an update channel, so you can move one machine first and keep your settings. Treat the speed claims as the vendor's until you have tried the open beta on your own long agent chats.
